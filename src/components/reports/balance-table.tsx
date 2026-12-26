import SectionTitle from "@/components/reports/section-title";
import EmptyState from "@/components/common/empty-state";
import { formatMoney } from "@/lib/utils/format";
import type { ResellerBalanceReport } from "@/lib/repositories/report.types";

export default function BalanceTable({
  balances,
}: {
  balances: ResellerBalanceReport;
}) {
  return (
    <section className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
      <SectionTitle
        title="الأرصدة الحالية لنقاط البيع"
        description="إجمالي المدين والدائن والرصيد من كل الحركات، ولا يتأثر بفلتر التاريخ"
      />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-right text-sm">
          <thead>
            <tr className="border-b border-[#E5EAF2] bg-[#F7F9FC] text-[#718096]">
              <th className="rounded-r-lg p-3 font-semibold">نقطة البيع</th>
              <th className="p-3 font-semibold">مدين</th>
              <th className="p-3 font-semibold">دائن</th>
              <th className="rounded-l-lg p-3 font-semibold">الرصيد</th>
            </tr>
          </thead>
          <tbody>
            {balances.balances.map((item) => (
              <tr
                key={item.reseller_id}
                className="border-b border-[#F0F3F8] last:border-0"
              >
                <td className="p-3 font-semibold text-[#17243B]">
                  {item.reseller_name}
                </td>
                <td className="p-3 text-red-600">
                  {formatMoney(item.total_debit)}
                </td>
                <td className="p-3 text-emerald-600">
                  {formatMoney(item.total_credit)}
                </td>
                <td className="p-3">
                  <div className={`font-bold ${
                    item.balance > 0
                      ? "text-red-600"
                      : item.balance < 0
                        ? "text-emerald-600"
                        : "text-[#718096]"
                  }`}>
                    {formatMoney(item.balance)}
                  </div>
                  <span className="text-xs text-[#94A3B8]">
                    {item.balance > 0
                      ? "عليه"
                      : item.balance < 0
                        ? "له"
                        : "مسدد"}
                  </span>
                </td>
              </tr>
            ))}
            {balances.balances.length === 0 && (
              <tr>
                <td colSpan={4} className="p-5">
                  <EmptyState variant="dashed" message="لا توجد نقاط بيع." />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
