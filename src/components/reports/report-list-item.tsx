import MoneyDisplay from "@/components/data-display/money-display";

export default function ReportListItem({
  name,
  documentNumber,
  date,
  amount,
  amountColor = "normal",
}: {
  name: string;
  documentNumber: string;
  date: string;
  amount: number;
  amountColor?: "normal" | "green";
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAF2] p-3 transition hover:bg-[#F9FAFC]">
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-[#17243B]">
          {name}
        </p>
        <p className="mt-1 text-xs text-[#94A3B8]">
          {documentNumber} <span className="mx-1">•</span> {date}
        </p>
      </div>
      <p className={`text-sm font-extrabold ${
        amountColor === "green" ? "text-emerald-600" : "text-[#17243B]"
      }`}>
        <MoneyDisplay value={amount} />
      </p>
    </div>
  );
}
