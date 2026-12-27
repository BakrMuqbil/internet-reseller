"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useSyncExternalStore,
} from "react";

import MenuIcon from "@/components/layout/menu-icon";
import { navigationItems } from "@/components/layout/navigation-items";

const STORAGE_KEY = "internet-reseller-recent-navigation";

const DEFAULT_ITEMS = [
  "/resellers",
  "/deliveries",
  "/payments",
  "/accounts",
];

const HOME_ITEM = {
  label: "الرئيسية",
  href: "/",
  icon: "dashboard",
};

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);

  window.addEventListener("storage", callback);

  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function notifyListeners() {
  listeners.forEach((callback) => callback());
}

function getSnapshot() {
  try {
    return (
      localStorage.getItem(STORAGE_KEY) ??
      JSON.stringify(DEFAULT_ITEMS)
    );
  } catch {
    return JSON.stringify(DEFAULT_ITEMS);
  }
}

function getServerSnapshot() {
  return JSON.stringify(DEFAULT_ITEMS);
}

function readSavedItems(validPaths: string[]) {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (path): path is string =>
        typeof path === "string" &&
        validPaths.includes(path)
    );
  } catch {
    return [];
  }
}

export default function BottomNavigation() {
  const pathname = usePathname();

  const storedItems = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const validPaths = navigationItems.map(
    (item) => item.href
  );

  let recentItems: string[] = [];

  try {
    const parsed: unknown = JSON.parse(storedItems);

    if (Array.isArray(parsed)) {
      recentItems = parsed.filter(
        (path): path is string =>
          typeof path === "string" &&
          validPaths.includes(path)
      );
    }
  } catch {
    recentItems = [];
  }

  if (recentItems.length === 0) {
    recentItems = DEFAULT_ITEMS;
  }

  useEffect(() => {
    const savedItems = readSavedItems(validPaths);

    const baseItems = savedItems.length
      ? savedItems
      : DEFAULT_ITEMS;

    const nextItems =
      pathname !== "/" && validPaths.includes(pathname)
        ? [
            pathname,
            ...baseItems.filter(
              (path) => path !== pathname
            ),
          ].slice(0, 4)
        : baseItems.slice(0, 4);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(nextItems)
      );

      notifyListeners();
    } catch {
      // يستمر الشريط بالعمل حتى عند تعذر التخزين.
    }
  }, [pathname]);

  const items = recentItems
    .map((href) =>
      navigationItems.find((item) => item.href === href)
    )
    .filter(
      (item): item is (typeof navigationItems)[number] =>
        Boolean(item)
    );

  const visibleItems = [HOME_ITEM, ...items];

  function isActive(href: string) {
    if (href === "/") return pathname === "/";

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/70 bg-white/95 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl"
      style={{
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div className="mx-auto grid h-[72px] max-w-xl grid-cols-5 items-center px-2">
        {visibleItems.map((item) => {
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="group flex h-full min-w-0 flex-col items-center justify-center gap-1 transition-all duration-200 active:scale-95"
            >
              <span
                className={`flex h-9 min-w-12 items-center justify-center rounded-2xl transition-all duration-200 ${
                  active
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                    : "text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600"
                }`}
              >
                <MenuIcon name={item.icon} />
              </span>

              <span
                className={`max-w-full truncate text-[10px] font-semibold transition-colors ${
                  active
                    ? "text-blue-700"
                    : "text-slate-500"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}