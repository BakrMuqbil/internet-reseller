import HomeHeader from "@/components/home/home-header";
import HomeMenuGrid from "@/components/home/home-menu-grid";

export default function HomePage() {
  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#F3F6FB] px-4 pb-10 pt-15 text-[#17243B] sm:px-6"
    >
      <div className="mx-auto max-w-2xl">
        <HomeHeader />

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#334155]">
            أقسام النظام
          </h2>
          <span className="text-xs text-[#94A3B8]">
            9 أقسام
          </span>
        </div>

        <HomeMenuGrid />

        <footer className="mt-8 border-t border-[#E2E8F0] pt-5 text-center">
          <p className="text-[11px] font-medium text-[#94A3B8]">
            مدير موزعي الإنترنت
          </p>
          <p className="mt-1 text-[10px] text-[#B0BAC8]">
            نظام إدارة نقاط البيع والتوزيع
          </p>
        </footer>
      </div>
    </main>
  );
}
