import type { ButtonHTMLAttributes } from "react";

/** الزر الأساسي لإجراء ترويسة الصفحة. */
export default function Button({ className = "", type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.98] ${className}`}
      {...props}
    />
  );
}
