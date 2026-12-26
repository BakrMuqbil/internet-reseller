
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import SideMenu from "@/components/layout/side-menu";

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const isHome = pathname === "/";

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    if (menuOpen) setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;

    const menu = document.querySelector<HTMLElement>("[data-side-menu]");
    const focusable = () => menu?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href]:not([tabindex="-1"])',
    );
    const frame = window.requestAnimationFrame(() => focusable()?.[0]?.focus());

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items?.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    const menuButton = menuButtonRef.current;
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
      menuButton?.focus();
    };
  }, [menuOpen]);

  const handleBack = useCallback(() => {
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }

    // النافذة المفتوحة تُغلق أولًا (ولا تُغلق أثناء الحفظ).
    const modal = document.querySelector("[data-modal]");
    if (modal) {
      modal.querySelector<HTMLButtonElement>('button[aria-label="إغلاق"]')?.click();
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
  }, [menuOpen, isHome, router]);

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

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen bg-[#F3F6FB]">

      {/* زر فتح القائمة */}
      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        ref={menuButtonRef}
        aria-label="فتح القائمة الرئيسية"
        aria-expanded={menuOpen}
        aria-controls="app-side-menu"
        className="fixed left-4 top-4 z-40 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-2xl text-[#17243B] shadow-lg shadow-slate-900/10 transition hover:bg-blue-50 active:scale-95"
      >
        ☰
      </button>

      {/* خلفية القائمة */}
      {menuOpen && (
        <button
          type="button"
          aria-label="إغلاق القائمة"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm"
        />
      )}

      <SideMenu
        menuOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        isActive={isActive}
      />

      {/* محتوى التطبيق */}
      <main className="min-h-screen">
        {!isHome && (
          <div className="flex items-center px-4 pb-2 pt-4 sm:px-6">
            <button
              type="button"
              onClick={() => router.replace("/")}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 active:scale-95"
              aria-label="العودة إلى الصفحة الرئيسية"
            >
              <span className="text-lg">→</span>
              العودة للرئيسية
            </button>
          </div>
        )}

        {children}
      </main>
    </div>
  );
}
