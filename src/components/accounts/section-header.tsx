import type { ReactNode } from "react";

export default function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-extrabold text-slate-800">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}
