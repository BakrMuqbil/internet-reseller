import MoneyDisplay from "@/components/data-display/money-display";
import { formatNumber } from "@/lib/utils/format";
import Link from "next/link";
import type { DashboardOverview } from "@/lib/repositories/dashboard/dashboard.types";

interface TopDebtorsProps {
  debtors: DashboardOverview["top_debtors"];
}

export default function TopDebtors({ debtors }: TopDebtorsProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <h2 className="font-bold text-slate-900">
            أعلى نقاط البيع مديونية
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            ترتيب نقاط البيع حسب الرصيد المدين الحالي
          </p>
        </div>

        <Link
          href="/accounts"
          className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
        >
          عرض الحسابات ←
        </Link>
      </div>

      {debtors.length === 0 ? (
        <div className="p-10 text-center">
          <div className="text-3xl">✓</div>
          <p className="mt-3 text-sm text-slate-500">
            لا توجد نقاط بيع مدينة حالياً.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {debtors.map((debtor, index) => (
            <div
              key={debtor.reseller_id}
              className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-slate-50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                  index === 0
                    ? "bg-red-100 text-red-700"
                    : "bg-slate-100 text-slate-600"
                }`}>
                  {formatNumber(index + 1)}
                </span>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-800">
                    {debtor.reseller_name}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    نقطة بيع مدين
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-left">
                <p className="text-sm font-extrabold text-red-600">
                  <MoneyDisplay value={debtor.balance} />
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
