import { formatBalance, formatMoney } from "@/components/accounts/helpers";

export default function StatementSummaryCard({
  title,
  value,
  color,
  isBalance = false,
}: {
  title: string;
  value: number;
  color: "slate" | "red" | "green" | "blue";
  isBalance?: boolean;
}) {
  const colors = {
    slate: "bg-slate-50 text-slate-800",
    red: "bg-rose-50 text-rose-700",
    green: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
  };

  return (
    <div className={`rounded-xl p-3.5 sm:p-4 ${colors[color]}`}>
      <p className="text-xs opacity-75">{title}</p>
      <p className="mt-2 break-words text-base font-extrabold sm:text-lg">
        {isBalance ? formatBalance(value) : formatMoney(value)}
      </p>
    </div>
  );
}
