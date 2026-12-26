export default function ShowMore({ remaining, onClick }: { remaining: number; onClick: () => void }) {
  if (remaining <= 0) return null;
  return (
    <div className="border-t border-slate-100 p-3">
      <button type="button" onClick={onClick} className="min-h-11 w-full rounded-xl border border-slate-200 text-sm font-bold text-[#2864D8] hover:bg-blue-50">
        عرض المزيد ({remaining})
      </button>
    </div>
  );
}
