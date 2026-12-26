export default function LoadingState({ message, variant = "plain" }: { message: string; variant?: "plain" | "card" }) {
  const card = variant === "card";

  return (
    <div role="status" className={card ? "rounded-2xl border border-[#E5EAF2] bg-white p-8 text-center" : "py-10 text-center text-sm text-slate-500"}>
      <span
        aria-hidden="true"
        className={`mx-auto mb-3 block animate-spin rounded-full border-t-[#2864D8] ${card ? "h-8 w-8 border-4 border-blue-100" : "h-7 w-7 border-2 border-blue-200"}`}
      />
      {card ? <p className="text-sm text-[#718096]">{message}</p> : message}
    </div>
  );
}
