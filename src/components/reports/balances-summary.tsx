import SectionTitle from "@/components/reports/section-title";
import SmallStat from "@/components/reports/small-stat";
import { formatMoney } from "@/lib/utils/format";
import type { ResellerBalanceReport } from "@/lib/repositories/report.types";

interface BalancesSummaryProps {
  balances: ResellerBalanceReport;
}

export default function BalancesSummary({ balances }: BalancesSummaryProps) {
  return (
    <section className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
      <SectionTitle
        title="ملخص الأرصدة الحالية"
        description="من كل الحركات المسجلة حتى الآن، ولا يتأثر بفلتر التاريخ"
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SmallStat
          title="عدد نقاط البيع"
          value={balances.total_resellers}
        />
        <SmallStat
          title="نقاط بيع مدينة"
          value={balances.debtor_count}
          color="red"
        />
        <SmallStat
          title="نقاط بيع دائنة"
          value={balances.creditor_count}
          color="green"
        />
        <SmallStat
          title="أرصدة صفرية"
          value={balances.balanced_count}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-red-50 p-4">
          <p className="text-sm text-red-700">
            إجمالي ديون نقاط البيع
          </p>
          <p className="mt-2 text-xl font-extrabold text-red-700">
            {formatMoney(balances.total_debt)}
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50 p-4">
          <p className="text-sm text-emerald-700">
            إجمالي أرصدة نقاط البيع الدائنة
          </p>
          <p className="mt-2 text-xl font-extrabold text-emerald-700">
            {formatMoney(balances.total_credit_balance)}
          </p>
        </div>
      </div>
    </section>
  );
}
