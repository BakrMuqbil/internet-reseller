

export default function SmallStat({
  title,
  value,
  color = "normal",
}: {
  title: string;
  value: number;
  color?: "normal" | "red" | "green";
}) {
  const valueColor = {
    normal: "text-[#17243B]",
    red: "text-red-600",
    green: "text-emerald-600",
  };

  return (
    <div className="rounded-xl bg-[#F7F9FC] p-3">
      <p className="text-xs text-[#718096]">{title}</p>
      <p className={`mt-2 text-2xl font-extrabold ${valueColor[color]}`}>
        {value.toLocaleString("en-US")}
      </p>
    </div>
  );
}
