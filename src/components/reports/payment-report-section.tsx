import SectionTitle from "@/components/reports/section-title";
import ReportListItem from "@/components/reports/report-list-item";
import EmptyState from "@/components/common/empty-state";
import { formatMoney } from "@/lib/utils/format";
import type { PaymentReport } from "@/lib/repositories/report.types";

interface PaymentReportSectionProps {
  payments: PaymentReport;
}

export default function PaymentReportSection({ payments }: PaymentReportSectionProps) {
  return (
    <section className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
      <SectionTitle
        title="تقرير التحصيلات"
        description="سندات التحصيل الأصلية خلال الفترة، والمعكوسة خلالها"
        action={
          <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
            {payments.total_count} سند
          </span>
        }
      />

      <div className="mb-4 rounded-xl bg-emerald-50 p-3">
        <p className="text-xs text-emerald-700">
          إجمالي قيمة التحصيلات
        </p>
        <p className="mt-1 text-lg font-extrabold text-emerald-700">
          {formatMoney(payments.total_amount)}
        </p>
        {payments.reversed_count > 0 && (
          <p className="mt-1 text-xs leading-6 text-[#526176]">
            المعكوس خلال الفترة: {formatMoney(payments.reversed_amount)} ({payments.reversed_count})
            <br />
            صافي التحصيلات: {formatMoney(payments.net_amount)}
          </p>
        )}
      </div>

      <div className="space-y-2">
        {payments.payments.map((item) => (
          <ReportListItem
            key={item.id}
            name={item.reseller_name}
            documentNumber={item.status === "reversed" ? `${item.document_number} (عُكس لاحقاً)` : item.document_number}
            date={item.payment_date}
            amount={item.amount}
            amountColor="green"
          />
        ))}

        {payments.reversals.length > 0 && (
          <h3 className="pt-2 text-xs font-bold text-orange-700">قيود عكسية خلال الفترة</h3>
        )}
        {payments.reversals.map((item) => (
          <ReportListItem
            key={`reversal-${item.id}`}
            name={item.reseller_name}
            documentNumber={`عكس ${item.document_number}`}
            date={item.reversal_date}
            amount={-item.amount}
          />
        ))}

        {payments.payments.length === 0 && payments.reversals.length === 0 && <EmptyState variant="dashed" message="لا توجد بيانات في الفترة المحددة." />}
      </div>
    </section>
  );
}
