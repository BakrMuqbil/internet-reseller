import SectionHeader from "@/components/accounts/section-header";
import EmptyState from "@/components/common/empty-state";
import StatementSummaryCard from "@/components/accounts/statement-summary-card";
import DateDisplay from "@/components/data-display/date-display";
import { formatBalance, formatMoney } from "@/components/accounts/helpers";
import type { AccountStatement, AccountTransaction } from "@/lib/repositories/account.types";
import { printDocument } from "@/lib/printing/print-document";

interface Props {
  statement: AccountStatement;
  onOpenTransaction: (transaction: AccountTransaction) => void;
}

function transactionLabel(type: string) {
  const labels: Record<string, string> = {
    delivery: "استلام كروت",

    payment: "تحصيل",

    opening_balance: "رصيد افتتاحي",
    return: "مرتجع",

  };
  return labels[type] ?? type;
}

export default function StatementDetails({ statement, onOpenTransaction }: Props) {
  return (
    <div className="space-y-5 border-t border-slate-100 pt-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <SectionHeader
          title={`كشف حساب: ${statement.reseller_name}`}
          description={`${statement.transactions.length} حركة مالية`}
        />
        <button
          type="button"
          onClick={() => void printDocument("كشف الحساب")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
        >
          <span aria-hidden="true">⎙</span>
          طباعة كشف الحساب
        </button>
      </div>

      <div className="printable-document space-y-5 bg-white text-[#17243B]">
        <header className="hidden border-b border-slate-200 pb-4 text-center print:block">
          <h2 className="text-xl font-extrabold">كشف حساب نقطة بيع</h2>
          <p className="mt-1 text-sm">{statement.reseller_name}</p>
          <p className="mt-1 text-xs text-slate-500">جميع الحركات المسجلة</p>
        </header>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatementSummaryCard title="الرصيد الافتتاحي" value={statement.opening_balance} color="slate" isBalance />
          <StatementSummaryCard title="إجمالي المدين" value={statement.total_debit} color="red" />
          <StatementSummaryCard title="إجمالي الدائن" value={statement.total_credit} color="green" />
          <StatementSummaryCard title="الرصيد الختامي" value={statement.closing_balance} color="blue" isBalance />
        </div>

        <section className="space-y-3">
          <h3 className="font-bold text-slate-800">تفاصيل الحركات المالية</h3>

          {statement.transactions.length === 0 ? (
            <EmptyState message="لا توجد حركات مالية لنقطة البيع المحددة." />
          ) : (
            <div className="overflow-hidden rounded-xl border border-[#E8EDF5]">
              <div className="hidden grid-cols-[1fr_1fr_1.5fr_1fr_1fr_1fr_auto] gap-3 bg-[#F8FAFD] px-4 py-3 text-xs font-bold text-slate-500 lg:grid print:grid print:grid-cols-[1fr_1fr_1.5fr_1fr_1fr_1fr]">
                <span>التاريخ</span><span>نوع الحركة</span><span>البيان</span><span>مدين</span><span>دائن</span><span>الرصيد التراكمي</span><span className="no-print">التفاصيل</span>
              </div>
              <div className="divide-y divide-slate-100">
                {statement.transactions.map((transaction) => {
                  const hasDocument = Boolean(
                    transaction.reference_id &&
                    (transaction.reference_type === "delivery" || transaction.reference_type === "payment" || transaction.reference_type === "return"),
                  );
                  return (
                    <article
                      key={transaction.id}
                      className="grid grid-cols-2 gap-x-3 gap-y-3 p-4 lg:grid-cols-[1fr_1fr_1.5fr_1fr_1fr_1fr_auto] lg:items-center lg:gap-3 print:grid-cols-[1fr_1fr_1.5fr_1fr_1fr_1fr]"
                    >
                      <div>
                        <p className="text-[11px] text-slate-400 lg:hidden print:hidden">التاريخ</p>
                        <p className="mt-1 text-sm text-slate-700 lg:mt-0"><DateDisplay value={transaction.transaction_date} /></p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 lg:hidden print:hidden">نوع الحركة</p>
                        <p className="mt-1 text-sm font-semibold text-slate-700 lg:mt-0">{transactionLabel(transaction.transaction_type)}</p>
                      </div>
                      <div className="col-span-2 lg:col-span-1 print:col-span-1">
                        <p className="text-[11px] text-slate-400 lg:hidden print:hidden">البيان</p>
                        <p className="mt-1 whitespace-normal text-sm text-slate-600 lg:mt-0">{transaction.description || "—"}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 lg:hidden print:hidden">مدين</p>
                        <p className="mt-1 text-sm font-semibold text-rose-600 lg:mt-0">{transaction.debit > 0 ? formatMoney(transaction.debit) : "—"}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 lg:hidden print:hidden">دائن</p>
                        <p className="mt-1 text-sm font-semibold text-emerald-600 lg:mt-0">{transaction.credit > 0 ? formatMoney(transaction.credit) : "—"}</p>
                      </div>
                      <div className="col-span-2 rounded-lg bg-blue-50 px-3 py-2 lg:col-span-1 lg:bg-transparent lg:p-0 print:col-span-1 print:bg-transparent print:p-0">
                        <p className="text-[11px] text-slate-400 lg:hidden print:hidden">الرصيد التراكمي</p>
                        <p className="mt-1 text-sm font-extrabold text-[#2864D8] lg:mt-0">{formatBalance(transaction.running_balance)}</p>
                      </div>
                      <div className="col-span-2 lg:col-span-1 no-print">
                        {hasDocument ? (
                          <button
                            type="button"
                            onClick={() => onOpenTransaction(transaction)}
                            className="min-h-9 rounded-lg border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
                          >
                            عرض السند
                          </button>
                        ) : <span className="text-xs text-slate-400">—</span>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <div className="rounded-xl bg-slate-50 p-3 text-xs leading-6 text-slate-600 print:bg-white">
          الرصيد الموجب يعني أن نقطة البيع مدينة، والرصيد السالب يعني أن لنقطة البيع رصيدًا دائنًا.
        </div>
      </div>
    </div>
  );
}
