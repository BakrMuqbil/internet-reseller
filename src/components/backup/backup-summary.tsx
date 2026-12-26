import type { DataSummary } from "@/lib/backup/backup.integrity";
import { formatMoney, formatNumber } from "@/lib/utils/format";

const LABELS: Record<string, string> = {
  resellers: "نقاط البيع",
  card_categories: "الفئات",
  deliveries: "التسليمات",
  payments: "التحصيلات",
  returns: "المرتجعات",
  account_transactions: "حركات الحساب",
  audit_logs: "سجلات التدقيق",
  settings: "الإعدادات",
};

/** أعداد السجلات وصافي الأرصدة، ومعها عمود «الحالي» إن وُجد للمقارنة. */
export default function BackupSummary({
  summary,
  previous,
}: {
  summary: DataSummary;
  previous?: DataSummary;
}) {
  const net = (value: DataSummary) => formatMoney(value.totalDebit - value.totalCredit);

  return (
    <table className="w-full text-sm">
      {previous && (
        <thead>
          <tr className="text-slate-500">
            <th className="py-1 text-right font-medium">البيان</th>
            <th className="py-1 text-left font-medium">قبل</th>
            <th className="py-1 text-left font-medium">بعد</th>
          </tr>
        </thead>
      )}
      <tbody className="divide-y divide-slate-100">
        {Object.entries(LABELS).map(([table, label]) => (
          <tr key={table}>
            <td className="py-1">{label}</td>
            {previous && (
              <td className="py-1 text-left">{formatNumber(previous.rowCounts[table] ?? 0)}</td>
            )}
            <td className="py-1 text-left">{formatNumber(summary.rowCounts[table] ?? 0)}</td>
          </tr>
        ))}
        <tr className="font-bold">
          <td className="py-1">صافي الأرصدة (مدين − دائن)</td>
          {previous && (
            <td className="py-1 text-left" dir="auto">{net(previous)}</td>
          )}
          <td className="py-1 text-left" dir="auto">{net(summary)}</td>
        </tr>
      </tbody>
    </table>
  );
}
