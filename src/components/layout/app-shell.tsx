"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { ArrowRight } from "lucide-react";

import BottomNavigation from "@/components/layout/bottom-navigation";
import { navigationItems } from "@/components/layout/navigation-items";

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const isHome = pathname === "/";

  const currentItem = navigationItems.find(
    (item) =>
      pathname === item.href ||
      pathname.startsWith(`${item.href}/`)
  );

  const pageTitle = isHome
    ? "الرئيسية"
    : currentItem?.label ?? "مدير موزعي الإنترنت";

  const handleBack = useCallback(() => {
    const modal = document.querySelector("[data-modal]");

    if (modal) {
      modal
        .querySelector<HTMLButtonElement>(
          'button[aria-label="إغلاق"]'
        )
        ?.click();

      return;
    }

    if (!isHome) {
      router.replace("/");
      return;
    }

    const confirmed = window.confirm(
      "هل تريد الخروج من التطبيق؟"
    );

    if (confirmed && Capacitor.isNativePlatform()) {
      void CapacitorApp.exitApp();
    }
  }, [isHome, router]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let removeListener: (() => void) | undefined;
    let active = true;

    CapacitorApp.addListener("backButton", () => {
      handleBack();
    }).then((listener) => {
      if (active) {
        removeListener = () => {
          void listener.remove();
        };
      } else {
        void listener.remove();
      }
    });

    return () => {
      active = false;
      removeListener?.();
    };
  }, [handleBack]);

  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-clip bg-[#F3F6FB]">

      {/* الشريط العلوي */}
      <header
        className="relative z-30 w-full overflow-hidden bg-gradient-to-l from-[#2449D8] to-[#365DEB] text-white shadow-[0_4px_18px_rgba(36,73,216,0.16)]"
        style={{
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        <div className="relative flex h-[150px] w-full items-center justify-center px-4">

          {/* عنوان الصفحة */}
          <h1 className="relative z-10 translate-y-[30px] text-2xl font-extrabold tracking-wide">
            {pageTitle}
          </h1>

          {/* زر العودة للرئيسية */}
          {!isHome && (
            <button
              type="button"
              onClick={() => router.replace("/")}
              aria-label="العودة للرئيسية"
              className="absolute right-4 top-[80%] z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-90"
            >
              <ArrowRight size={27} strokeWidth={2.5} />
            </button>
          )}

          {/* الزخارف */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-8 -top-10 h-32 w-32 rounded-full bg-white/[0.06]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -bottom-16 h-36 w-36 rounded-full bg-white/[0.06]"
          />
        </div>
      </header>

      {/* محتوى الصفحة */}
      <div className="min-h-[calc(100dvh-150px)] w-full min-w-0 pb-[calc(88px+env(safe-area-inset-bottom))]">
        {children}
      </div>

      {/* شريط التنقل السفلي */}
      <BottomNavigation />

    </div>
  );
}