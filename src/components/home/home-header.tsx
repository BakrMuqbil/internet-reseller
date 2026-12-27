
export default function HomeHeader() {
  return (
    <header className="mb-6 flex items-center gap-3 rounded-2xl border border-[#E5EAF2] bg-white px-4 py-3 shadow-[0_3px_14px_rgba(31,52,86,0.04)]">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E8F0FF] text-[#2864D8]">
        <svg
          width="27"
          height="27"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 9a14 14 0 0 1 18 0" />
          <path d="M6 12a9 9 0 0 1 12 0" />
          <path d="M9 15a4.5 4.5 0 0 1 6 0" />
          <circle cx="12" cy="19" r="1" fill="currentColor" />
        </svg>
      </div>

      <div className="min-w-0 flex-1">
        <h1 className="text-lg font-extrabold tracking-tight text-[#17243B]">
          شبكة العمدة
        </h1>

        <p className="mt-1 text-xs font-medium text-[#64748B]">
          نظام إدارة نقاط البيع والتوزيع
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-center gap-1">
        <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.12)]" />
        <span className="text-[9px] font-semibold text-[#94A3B8]">
          نشط
        </span>
      </div>
    </header>
  );
}
