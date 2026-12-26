"use client";

import { errorText } from "@/lib/utils/errors";
import PageContainer from "@/components/layout/page-container";
import Button from "@/components/ui/button";
import ErrorMessage from "@/components/common/error-message";
import PaymentForm from "@/components/payments/payment-form";
import PaymentHistory from "@/components/payments/payment-history";
import PaymentStatCard from "@/components/payments/payment-stat-card";
import { validatePaymentForm } from "@/components/payments/helpers";
import { formatMoney } from "@/lib/utils/format";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { PostCommitError } from "@/lib/database/transaction";
import { paymentService } from "@/lib/services/payment.service";
import { localDate } from "@/lib/utils/date";
import { resellerService } from "@/lib/services/reseller.service";

import type { Payment } from "@/lib/repositories/payment.types";
import type { Reseller } from "@/lib/repositories/reseller.types";

function getTodayDate(): string {
  return localDate();
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [totalPaymentCount, setTotalPaymentCount] = useState(0);
  const [postedSummary, setPostedSummary] = useState({
    count: 0,
    total_amount: 0,
  });
  const [resellers, setResellers] = useState<Reseller[]>([]);

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [resellerId, setResellerId] = useState("");
  const [paymentDate, setPaymentDate] = useState(getTodayDate);
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [notes, setNotes] = useState("");
  const [historySearch, setHistorySearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadingMorePayments, setLoadingMorePayments] = useState(false);
  const [hasMorePayments, setHasMorePayments] = useState(false);
  const historyRequestRef = useRef(0);
  const [saving, setSaving] = useState(false);
  const [deletingPaymentId, setDeletingPaymentId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    const requestId = ++historyRequestRef.current;
    try {
      setLoading(true);
      setLoadingMorePayments(false);
      setError("");

      const [paymentsData, resellersData, summaryData, countData] = await Promise.all([
        paymentService.list({ search: historySearch, limit: 51, offset: 0 }),
        resellerService.list(),
        paymentService.getPostedSummary(),
        paymentService.getCount(),
      ]);

      if (requestId !== historyRequestRef.current) return;
      setPayments(paymentsData.slice(0, 50));
      setHasMorePayments(paymentsData.length > 50);
      setTotalPaymentCount(countData);
      setPostedSummary(summaryData);
      setResellers(
        resellersData.filter((reseller) => reseller.status === "active"),
      );
    } catch (err) {
      if (requestId === historyRequestRef.current) {
        setError(errorText(err, "تعذر تحميل بيانات التحصيلات."));
      }
    } finally {
      if (requestId === historyRequestRef.current) setLoading(false);
    }
  }, [historySearch]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void loadData();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loadData]);

  const loadMorePayments = async () => {
    if (loadingMorePayments || !hasMorePayments) return;
    const requestId = ++historyRequestRef.current;
    setLoadingMorePayments(true);
    try {
      const nextPage = await paymentService.list({
        search: historySearch,
        limit: 51,
        offset: payments.length,
      });
      if (requestId !== historyRequestRef.current) return;
      setPayments((current) => [...current, ...nextPage.slice(0, 50)]);
      setHasMorePayments(nextPage.length > 50);
    } catch (err) {
      if (requestId === historyRequestRef.current) {
        setError(errorText(err, "تعذر تحميل بقية سندات التحصيل."));
      }
    } finally {
      if (requestId === historyRequestRef.current) setLoadingMorePayments(false);
    }
  };

  const openNewPaymentForm = () => {
    setError("");
    setIsFormOpen(true);
    requestAnimationFrame(() => {
      document.getElementById("new-payment-form")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const resetForm = () => {
    setAmount("");
    setPaymentMethod("");
    setNotes("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setError("");
    setSuccess("");

    const selectedReseller = resellers.find(
      (item) => item.id === Number(resellerId),
    );
    const { error: validationError, parsedAmount } = validatePaymentForm({
      resellerId,
      amount,
      reseller: selectedReseller,
    });

    if (validationError || !selectedReseller) {
      setError(validationError ?? "تعذر التحقق من البيانات.");
      return;
    }

    const confirmed = window.confirm(
      `تأكيد تسجيل تحصيل بقيمة ${formatMoney(parsedAmount)} من نقطة البيع "${selectedReseller.name}"؟\n\nسيتم اعتماد سند التحصيل وتحديث الحساب مباشرة.`,
    );
    if (!confirmed) return;
    submittingRef.current = true;

    try {
      setSaving(true);

      await paymentService.createAndPost({
        reseller_id: Number(resellerId),
        payment_date: paymentDate,
        amount: parsedAmount,
        payment_method: paymentMethod || null,
        notes: notes.trim() || null,
      });

      resetForm();
      setIsFormOpen(false);
      setSuccess("تم تسجيل واعتماد سند التحصيل بنجاح.");
      await loadData();
    } catch (err) {
      if (err instanceof PostCommitError) {
        resetForm();
        setIsFormOpen(false);
        await loadData();
        setError(err.message);
        return;
      }

      setError(
        errorText(err, "تعذر تسجيل سند التحصيل."),
      );
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const deletePayment = async (payment: import("@/lib/repositories/payment.types").Payment) => {
    if (deletingPaymentId !== null) return;
    if (!window.confirm(`هل أنت متأكد من حذف سند التحصيل ${payment.document_number}؟ سيتم حذف الحركة المالية المرتبطة به وتحديث الرصيد.`)) return;
    try {
      setDeletingPaymentId(payment.id);
      await paymentService.delete(payment.id);
      setSuccess("تم حذف سند التحصيل وتحديث الحسابات.");
      await loadData();
    } catch (err) {
      setError(errorText(err, "تعذر حذف سند التحصيل."));
    } finally {
      setDeletingPaymentId(null);
    }
  };

  const filteredPayments = payments;

  return (
    <PageContainer>
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F0FF] text-xl font-bold text-[#2864D8]">
              ر.ي
            </span>

            <div>
              <h1 className="text-xl font-extrabold text-[#17243B] sm:text-2xl">
                التحصيلات
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                تسجيل المبالغ المستلمة ومتابعة سندات التحصيل
              </p>
            </div>
          </div>

          <Button onClick={openNewPaymentForm}>
            <span className="text-lg">+</span>
            تحصيل جديد
          </Button>
        </header>

        {/* Alerts */}
        {success && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700"
          >
            <div className="flex items-center gap-2">
              <span>✓</span>
              {success}
            </div>
          </div>
        )}

        {error && (
          <ErrorMessage message={error} />
        )}

        {/* Statistics */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <PaymentStatCard
            title="إجمالي السندات"
            value={totalPaymentCount}
            type="total"
          />
          <PaymentStatCard
            title="السندات المعتمدة"
            value={postedSummary.count}
            type="posted"
          />
          <PaymentStatCard
            title="إجمالي التحصيلات"
            value={formatMoney(postedSummary.total_amount)}
            type="amount"
          />
        </section>

        {/* New Payment Form (Hidden until triggered) */}
        {isFormOpen && (
          <PaymentForm
            resellers={resellers}
            resellerId={resellerId}
            paymentDate={paymentDate}
            amount={amount}
            paymentMethod={paymentMethod}
            notes={notes}
            saving={saving}
            loading={loading}
            onResellerChange={setResellerId}
            onDateChange={setPaymentDate}
            onAmountChange={setAmount}
            onMethodChange={setPaymentMethod}
            onNotesChange={setNotes}
            onSubmit={handleSubmit}
            onClose={() => setIsFormOpen(false)}
          />
        )}

        {/* Payment History */}
        <PaymentHistory
          payments={filteredPayments}
          loading={loading}
          search={historySearch}
          onSearchChange={setHistorySearch}
          onRefresh={() => void loadData()}
          onDelete={(payment) => void deletePayment(payment)}
          deletingPaymentId={deletingPaymentId}
          hasMore={hasMorePayments}
          loadingMore={loadingMorePayments}
          onLoadMore={() => void loadMorePayments()}
        />
      </div>
    </PageContainer>
  );
}
