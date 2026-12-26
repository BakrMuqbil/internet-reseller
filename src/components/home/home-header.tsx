export default function HomeHeader() {
  return (
    <header className="mb-7 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F0FF] text-[#2864D8]">
        <svg
          width="30"
          height="30"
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

      <h1 className="text-2xl font-extrabold tracking-tight text-[#17243B] sm:text-3xl">
        شبكة العمدة
      </h1>

      <p className="mt-2 text-sm font-semibold text-[#64748B]">
        القائمة الرئيسية
      </p>

      <p className="mt-2 text-xs text-[#94A3B8]">
        جميع أدوات الإدارة في مكان واحد
      </p>
    </header>
  );
}
