import type { ReactNode } from "react";
import Card from "@/components/ui/card";

const TONES = {
  total: { icon: "bg-blue-50 text-blue-600", number: "text-slate-900" },
  active: { icon: "bg-emerald-50 text-emerald-600", number: "text-emerald-600" },
  inactive: { icon: "bg-rose-50 text-rose-600", number: "text-rose-600" },
};

interface StatCardProps {
  title: string;
  value: number;
  tone: keyof typeof TONES;
  icon: ReactNode;
}

export default function StatCard({ title, value, tone, icon }: StatCardProps) {
  return (
    <Card className="p-3.5 sm:p-5">
      <div className="flex items-center justify-between gap-1">
        <p className="text-[11px] font-semibold leading-5 text-slate-500 sm:text-sm">{title}</p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${TONES[tone].icon}`}>{icon}</span>
      </div>
      <p className={`mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl ${TONES[tone].number}`}>{value}</p>
    </Card>
  );
}
