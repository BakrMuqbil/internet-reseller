
"use client";

import { errorText } from "@/lib/utils/errors";
import PageContainer from "@/components/layout/page-container";
import { localDate } from "@/lib/utils/date";
import BalanceTable from "@/components/reports/balance-table";
import BalancesSummary from "@/components/reports/balances-summary";
import DeliveryReportSection from "@/components/reports/delivery-report-section";
import FinancialSummary from "@/components/reports/financial-summary";
import PaymentReportSection from "@/components/reports/payment-report-section";
import ReportFilters from "@/components/reports/report-filters";
import LoadingState from "@/components/common/loading-state";
import { useCallback, useEffect, useRef, useState } from "react";
import { reportService } from "@/lib/services/report.service";
import type {
  DeliveryReport,
  PaymentReport,
  PeriodSummaryReport,
  ReportDateFilters,
  ResellerBalanceReport,
} from "@/lib/repositories/report.types";
import { resellerService } from "@/lib/services/reseller.service";
import type { Reseller } from "@/lib/repositories/reseller.types";


export default function ReportsPage() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState(localDate());
  const [resellerId, setResellerId] = useState("");

  const [resellers, setResellers] = useState<Reseller[]>([]);
  const [summary, setSummary] = useState<PeriodSummaryReport | null>(null);
  const [deliveries, setDeliveries] = useState<DeliveryReport | null>(null);
  const [payments, setPayments] = useState<PaymentReport | null>(null);
  const [balances, setBalances] = useState<ResellerBalanceReport | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const requestRef = useRef(0);
  const loadReports = useCallback(async () => {
    const request = ++requestRef.current;
    setLoading(true);
    setError("");

    try {
      const filters: ReportDateFilters = {
        ...(fromDate ? { from_date: fromDate } : {}),
        ...(toDate ? { to_date: toDate } : {}),
        ...(resellerId ? { reseller_id: Number(resellerId) } : {}),
      };

      const [
        resellerList,
        periodSummary,
        deliveryReport,
        paymentReport,
        balanceReport,
      ] = await Promise.all([
        resellerService.list(),
        reportService.getPeriodSummary(filters),
        reportService.getDeliveryReport(filters),
        reportService.getPaymentReport(filters),
        reportService.getResellerBalanceReport(
          resellerId ? { reseller_id: Number(resellerId) } : {}
        ),
      ]);

      if (request !== requestRef.current) return;
      setResellers(resellerList);
      setSummary(periodSummary);
      setDeliveries(deliveryReport);
      setPayments(paymentReport);
      setBalances(balanceReport);
    } catch (err) {
      if (request !== requestRef.current) return;
      // لا تبقى أرقام فلتر سابق معروضة تحت الفلتر الجديد.
      setSummary(null);
      setDeliveries(null);
      setPayments(null);
      setBalances(null);
      setError(
        errorText(err, "تعذر تحميل التقارير.")
      );
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [fromDate, toDate, resellerId]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void loadReports();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loadReports]);

  const resetFilters = () => {
    setFromDate("");
    setToDate(localDate());
    setResellerId("");
  };

  return (
    <PageContainer>
      <div className="mx-auto max-w-6xl space-y-5">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#17243B]">
              التقارير
            </h1>
            <p className="mt-1 text-sm text-[#718096]">
              نظرة شاملة على الحركة المالية وأرصدة نقاط البيع.
            </p>
          </div>

          <button
            onClick={() => void loadReports()}
            disabled={loading}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#2864D8] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
          >
            <span>↻</span>
            تحديث التقارير
          </button>
        </header>

        {/* Filters */}
        <ReportFilters
          fromDate={fromDate}
          toDate={toDate}
          resellerId={resellerId}
          resellers={resellers}
          loading={loading}
          onFromChange={setFromDate}
          onToChange={setToDate}
          onResellerChange={setResellerId}
          onApply={() => void loadReports()}
          onReset={resetFilters}
        />

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingState variant="card" message="جاري تحميل التقارير..." />
        ) : (
          <>
            {/* Financial Summary */}
            {summary && <FinancialSummary summary={summary} />}

            {/* Reseller Balances */}
            {balances && <BalancesSummary balances={balances} />}

            {balances && <BalanceTable balances={balances} />}

            {/* Deliveries */}
            {deliveries && <DeliveryReportSection deliveries={deliveries} />}

            {/* Payments */}
            {payments && <PaymentReportSection payments={payments} />}
          </>
        )}
      </div>
    </PageContainer>
  );
}
