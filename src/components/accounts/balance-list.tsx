import SectionHeader from "@/components/accounts/section-header";
import EmptyState from "@/components/common/empty-state";
import LoadingState from "@/components/common/loading-state";
import { formatMoney, getBalanceClasses, getBalanceLabel } from "@/components/accounts/helpers";
import type { AccountBalance } from "@/lib/repositories/account.types";

export default function BalanceList({
  balances,
  loading,
  totalDebit,
}: {
  balances: AccountBalance[];
  loading: boolean;
  totalDebit: number;
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-5">
      <SectionHeader
        title="أرصدة نقاط البيع"
        description="ملخص المديونية والأرصدة الدائنة لكل نقطة بيع"
        action={
          <span className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
            إجمالي الحركات المدينة: {loading ? "..." : formatMoney(totalDebit)}
          </span>
        }
      />

      {loading ? (
        <LoadingState message="جارٍ تحميل الأرصدة..." />
      ) : balances.length === 0 ? (
        <EmptyState message="لا توجد نقاط بيع مسجلة." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E8EDF5]">
          <div className="hidden grid-cols-[1.4fr_1fr_1fr_1fr_100px] gap-3 bg-[#F8FAFD] px-4 py-3 text-xs font-bold text-slate-500 sm:grid">
            <span>نقطة البيع</span>
            <span>إجمالي المدين</span>
            <span>إجمالي الدائن</span>
            <span>الرصيد</span>
            <span>الحالة</span>
          </div>

          <div className="divide-y divide-slate-100">
            {balances.map((item) => (
              <BalanceItem key={item.reseller_id} item={item} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function BalanceItem({ item }: { item: AccountBalance }) {
  const balanceStyle = getBalanceClasses(item.balance);

  return (
    <article className="grid grid-cols-2 gap-x-3 gap-y-4 p-4 transition hover:bg-slate-50/70 sm:grid-cols-[1.4fr_1fr_1fr_1fr_100px] sm:items-center sm:gap-3">
      <div className="col-span-2 sm:col-span-1">
        <p className="text-[11px] text-slate-400 sm:hidden">
          نقطة البيع
        </p>
        <p className="mt-1 font-extrabold text-slate-800 sm:mt-0">
          {item.reseller_name}
        </p>
      </div>

      <div>
        <p className="text-[11px] text-slate-400 sm:hidden">
          إجمالي المدين
        </p>
        <p className="mt-1 text-sm font-semibold text-rose-600 sm:mt-0">
          {formatMoney(item.total_debit)}
        </p>
      </div>

      <div>
        <p className="text-[11px] text-slate-400 sm:hidden">
          إجمالي الدائن
        </p>
        <p className="mt-1 text-sm font-semibold text-emerald-600 sm:mt-0">
          {formatMoney(item.total_credit)}
        </p>
      </div>

      <div>
        <p className="text-[11px] text-slate-400 sm:hidden">
          الرصيد
        </p>
        <p className={`mt-1 text-sm font-extrabold sm:mt-0 ${balanceStyle.text}`}>
          {formatMoney(item.balance)}
        </p>
      </div>

      <div className="flex items-center">
        <span
          className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${balanceStyle.badge}`}
        >
          {getBalanceLabel(item.balance)}
        </span>
      </div>
    </article>
  );
}
