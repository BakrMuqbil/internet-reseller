import type { ReactNode } from "react";

export default function SectionTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="font-bold text-[#17243B]">{title}</h2>
        {description && (
          <p className="mt-1 text-xs text-[#718096]">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
