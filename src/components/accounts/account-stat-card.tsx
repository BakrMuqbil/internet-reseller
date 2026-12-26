

export default function AccountStatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string | number;
  icon: string;
  color: "blue" | "red" | "green" | "indigo";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    red: "bg-rose-50 text-rose-700",
    green: "bg-emerald-50 text-emerald-700",
    indigo: "bg-indigo-50 text-indigo-700",
  };

  return (
    <div className="rounded-2xl border border-[#E5EAF2] bg-white p-3 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-5">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg font-bold ${colors[color]}`}
      >
        {icon}
      </span>

      <p className="mt-3 text-[11px] font-semibold text-slate-500 sm:text-sm">
        {title}
      </p>

      <p className="mt-1 break-words text-lg font-extrabold text-[#17243B] sm:text-xl">
        {value}
      </p>
    </div>
  );
}
