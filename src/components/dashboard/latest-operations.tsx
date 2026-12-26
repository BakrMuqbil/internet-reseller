import DateDisplay from "@/components/data-display/date-display";
import { formatMoney } from "@/lib/utils/format";
import Link from "next/link";
import type { DashboardOperation, DashboardOverview } from "@/lib/repositories/dashboard/dashboard.types";

function getOperationInfo(type: DashboardOperation["type"]) {
  switch (type) {
    case "delivery":
      return {
        title: "تسليم كروت",
        color: "bg-blue-50 text-blue-700",
        icon: "⇧",
        sign: "+",
        href: "/deliveries",
      };

    case "payment":
      return {
        title: "تحصيل دفعة",
        color: "bg-emerald-50 text-emerald-700",
        icon: "⇩",
        sign: "-",
        href: "/payments",
      };

    case "return":
      return {
        title: "مرتجع",
        color: "bg-orange-50 text-orange-700",
        icon: "↩",
        sign: "-",
        href: null,
      };
  }
}

interface LatestOperationsProps {
  operations: DashboardOverview["latest_operations"];
}

export default function LatestOperations({ operations }: LatestOperationsProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <h2 className="font-bold text-slate-900">
            آخر العمليات
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            أحدث سندات التسليم والتحصيل والمرتجعات
          </p>
        </div>

        <Link
          href="/reports"
          className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200"
        >
          عرض التقارير
        </Link>
      </div>

      {operations.length === 0 ? (
        <div className="p-10 text-center">
          <div className="text-3xl">📋</div>
          <p className="mt-3 text-sm text-slate-500">
            لا توجد عمليات مسجلة حتى الآن.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {operations.map((operation) => {
            const info = getOperationInfo(operation.type);

            const content = (
              <div className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-slate-50">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg ${info.color}`}>
                    {info.icon}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-800">
                      {operation.reseller_name}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span>{info.title}</span>
                      <span>•</span>
                      <span>{operation.document_number}</span>
                      <span>•</span>
                      <span><DateDisplay value={operation.operation_date.slice(0, 10)} variant="en-short" empty="-" /></span>
                    </div>
                  </div>
                </div>

                <span className="shrink-0 text-sm font-extrabold text-slate-800">
                  {info.sign} {formatMoney(operation.amount)}
                </span>
              </div>
            );

            return info.href ? (
              <Link
                key={`${operation.type}-${operation.id}`}
                href={info.href}
                className="block"
              >
                {content}
              </Link>
            ) : (
              <div key={`${operation.type}-${operation.id}`}>
                {content}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
