import { UI_CLASSES } from "@/components/payments/styles";

type StatType = "total" | "posted" | "amount";

const STAT_META: Record<
  StatType,
  { symbol: string; iconClass: string; valueClass: string }
> = {
  total: {
    symbol: "≡",
    iconClass: "bg-blue-50 text-blue-700",
    valueClass: "text-[#17243B]",
  },
  posted: {
    symbol: "✓",
    iconClass: "bg-emerald-50 text-emerald-700",
    valueClass: "text-emerald-700",
  },
  amount: {
    symbol: "ر.ي",
    iconClass: "bg-indigo-50 text-indigo-700",
    valueClass: "text-[#2864D8]",
  },
};

export default function PaymentStatCard({
  title,
  value,
  type,
}: {
  title: string;
  value: string | number;
  type: StatType;
}) {
  const meta = STAT_META[type];
  const valueSizeClass =
    type === "amount"
      ? "break-words text-sm sm:text-xl"
      : "text-xl sm:text-2xl";

  return (
    <div className={`${UI_CLASSES.card} p-3 sm:p-5`}>
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ${meta.iconClass}`}
      >
        {meta.symbol}
      </span>
      <p className="mt-3 text-[11px] font-semibold text-slate-500 sm:text-sm">
        {title}
      </p>
      <p className={`mt-1 font-extrabold ${valueSizeClass} ${meta.valueClass}`}>
        {value}
      </p>
    </div>
  );
}
