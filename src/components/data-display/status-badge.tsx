const STATUS = {
  posted: { label: "معتمد", className: "bg-emerald-50 text-emerald-700" },
  reversed: { label: "معكوس", className: "bg-rose-50 text-rose-700" },
  draft: { label: "مسودة", className: "bg-slate-100 text-slate-600" },
};

interface StatusBadgeProps {
  status: string;
  size?: "default" | "compact";
  draftTone?: "neutral" | "warning";
}

export default function StatusBadge({ status, size = "compact", draftTone = "neutral" }: StatusBadgeProps) {
  const key = status === "posted" || status === "reversed" ? status : "draft";
  const className = key === "draft" && draftTone === "warning" ? "bg-amber-50 text-amber-700" : STATUS[key].className;

  return (
    <span className={`inline-flex rounded-full px-3 text-xs font-bold ${size === "compact" ? "py-1" : "py-1.5"} ${className}`}>
      {STATUS[key].label}
    </span>
  );
}
