import type { HTMLAttributes } from "react";

export default function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-[#E5EAF2] bg-white shadow-[0_3px_12px_rgba(31,52,86,0.04)] ${className}`}
      {...props}
    />
  );
}
