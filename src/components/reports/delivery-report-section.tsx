import SectionTitle from "@/components/reports/section-title";
import ReportListItem from "@/components/reports/report-list-item";
import EmptyState from "@/components/common/empty-state";
import { formatMoney } from "@/lib/utils/format";
import type { DeliveryReport } from "@/lib/repositories/report.types";

interface DeliveryReportSectionProps {
  deliveries: DeliveryReport;
}

export default function DeliveryReportSection({ deliveries }: DeliveryReportSectionProps) {
  return (
    <section className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
      <SectionTitle
        title="تقرير التسليمات"
        description="سندات التسليم الأصلية خلال الفترة، والمعكوسة خلالها"
        action={
          <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
            {deliveries.total_count} سند
          </span>
        }
      />

      <div className="mb-4 rounded-xl bg-[#F7F9FC] p-3">
        <p className="text-xs text-[#718096]">
          إجمالي قيمة التسليمات
        </p>
        <p className="mt-1 text-lg font-extrabold text-[#17243B]">
          {formatMoney(deliveries.total_amount)}
        </p>
        {deliveries.reversed_count > 0 && (
          <p className="mt-1 text-xs leading-6 text-[#526176]">
            المعكوس خلال الفترة: {formatMoney(deliveries.reversed_amount)} ({deliveries.reversed_count})
            <br />
            صافي التسليمات: {formatMoney(deliveries.net_amount)}
          </p>
        )}
      </div>

      <div className="space-y-2">
        {deliveries.deliveries.map((item) => (
          <ReportListItem
            key={item.id}
            name={item.reseller_name}
            documentNumber={item.status === "reversed" ? `${item.document_number} (عُكس لاحقاً)` : item.document_number}
            date={item.document_date}
            amount={item.total_amount}
          />
        ))}

        {deliveries.reversals.length > 0 && (
          <h3 className="pt-2 text-xs font-bold text-orange-700">قيود عكسية خلال الفترة</h3>
        )}
        {deliveries.reversals.map((item) => (
          <ReportListItem
            key={`reversal-${item.id}`}
            name={item.reseller_name}
            documentNumber={`عكس ${item.document_number}`}
            date={item.reversal_date}
            amount={-item.amount}
          />
        ))}

        {deliveries.deliveries.length === 0 && deliveries.reversals.length === 0 && <EmptyState variant="dashed" message="لا توجد بيانات في الفترة المحددة." />}
      </div>
    </section>
  );
}
