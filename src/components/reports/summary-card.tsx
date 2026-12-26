

export default function SummaryCard({
  title,
  value,
  detail,
  icon,
  accent = "blue",
}: {
  title: string;
  value: string;
  detail: string;
  icon: string;
  accent?: "blue" | "green" | "orange";
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    orange: "bg-orange-50 text-orange-700",
  };

  return (
    <div className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-[#718096]">{title}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ${styles[accent]}`}>
          {icon}
        </span>
      </div>
      <p className="mt-3 text-xl font-extrabold text-[#17243B]">
        {value}
      </p>
      <p className="mt-1 text-xs text-[#94A3B8]">{detail}</p>
    </div>
  );
}
