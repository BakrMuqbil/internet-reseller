import SectionTitle from "@/components/reports/section-title";
import SummaryCard from "@/components/reports/summary-card";
import { formatMoney } from "@/lib/utils/format";
import type { PeriodSummaryReport } from "@/lib/repositories/report.types";

interface FinancialSummaryProps {
  summary: PeriodSummaryReport;
}

export default function FinancialSummary({ summary }: FinancialSummaryProps) {
  const { account } = summary;
  const reversedNote = (amount: number, count: number) =>
    count > 0 ? ` · معكوس خلال الفترة: ${formatMoney(amount)} (${count})` : "";

  return (
    <section>
      <SectionTitle
        title="ملخص الحركة المالية"
        description="السندات الأصلية المعتمدة بتاريخ الفترة، والمعكوسة بتاريخ العكس"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          title="إجمالي التسليمات"
          value={formatMoney(summary.total_deliveries)}
          detail={`${summary.deliveries_count} سند تسليم${reversedNote(summary.reversed_deliveries, summary.reversed_deliveries_count)}`}
          icon="↗"
          accent="blue"
        />

        <SummaryCard
          title="إجمالي التحصيلات"
          value={formatMoney(summary.total_payments)}
          detail={`${summary.payments_count} سند تحصيل${reversedNote(summary.reversed_payments, summary.reversed_payments_count)}`}
          icon="↙"
          accent="green"
        />

        <SummaryCard
          title="إجمالي المرتجعات"
          value={formatMoney(summary.total_returns)}
          detail={`${summary.returns_count} سند مرتجع${reversedNote(summary.reversed_returns, summary.reversed_returns_count)}`}
          icon="↩"
          accent="green"
        />

        <SummaryCard
          title="صافي الحركة"
          value={formatMoney(summary.net_movement)}
          detail="التسليمات ناقص التحصيلات والمرتجعات، بعد خصم المعكوس من كل منها"
          icon="⇄"
          accent="orange"
        />
      </div>

      <div className="mt-4 rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
        <SectionTitle
          title="حركة الحساب خلال الفترة"
          description="من قيود الحسابات، وتشمل القيود العكسية في تاريخ العكس. الموجب مدين والسالب دائن."
        />
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(
            [
              ["رصيد أول الفترة", account.opening_balance],
              ["مدين الفترة", account.total_debit],
              ["دائن الفترة", account.total_credit],
              ["رصيد آخر الفترة", account.closing_balance],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-xl bg-[#F7F9FC] p-3">
              <dt className="text-xs text-[#718096]">{label}</dt>
              <dd className="mt-1 break-words font-extrabold text-[#17243B]">
                {formatMoney(value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
