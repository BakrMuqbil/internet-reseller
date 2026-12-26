import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description: string;
  icon: ReactNode;
  action?: ReactNode;
}

export default function PageHeader({ title, description, icon, action }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F0FF] text-[#2864D8]">{icon}</span>
        <div>
          <h1 className="text-xl font-extrabold text-[#17243B] sm:text-2xl">{title}</h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">{description}</p>
        </div>
      </div>
      {action}
    </header>
  );
}
