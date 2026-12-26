export default function EmptyState({ message, variant = "soft" }: { message: string; variant?: "soft" | "dashed" }) {
  return (
    <div
      className={
        variant === "dashed"
          ? "rounded-xl border border-dashed border-[#E5EAF2] bg-[#F9FAFC] p-6 text-center text-sm text-[#718096]"
          : "rounded-xl bg-slate-50 px-4 py-10 text-center text-sm text-slate-500"
      }
    >
      {message}
    </div>
  );
}
