
"use client";

import { errorText } from "@/lib/utils/errors";
import DashboardStats from "@/components/dashboard/dashboard-stats";
import DateRangeFilter from "@/components/dashboard/date-range-filter";
import LatestOperations from "@/components/dashboard/latest-operations";
import TopDebtors from "@/components/dashboard/top-debtors";
import { localDate } from "@/lib/utils/date";
import { useCallback, useEffect, useRef, useState } from "react";

import { dashboardService } from "@/lib/services/dashboard.service";

import type {
  DashboardOverview,
} from "@/lib/repositories/dashboard/dashboard.types";


export default function Home() {
  const now = new Date();

  const [fromDate, setFromDate] = useState(
    localDate(new Date(now.getFullYear(), now.getMonth(), 1)),
  );

  const [toDate, setToDate] = useState(localDate(now));

  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const loadDashboard = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");

    try {
      const result = await dashboardService.getOverview(
        fromDate,
        toDate,
      );

      if (requestId !== requestRef.current) return;
      setData(result);
    } catch (err) {
      console.error("Dashboard loading error:", err);

      if (requestId === requestRef.current) {
        setError(errorText(err, "تعذر تحميل بيانات لوحة التحكم."));
      }
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void loadDashboard();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loadDashboard]);

  return (
    <div dir="rtl" className="min-h-screen bg-[#F3F6FB]">

      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pr-14">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-blue-600">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                نظام إدارة موزعي الإنترنت
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                لوحة التحكم
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                ملخص شامل لحركة نقاط البيع والأرصدة المالية
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadDashboard()}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
            >
              <span className="text-lg">
                {loading ? "…" : "↻"}
              </span>
              تحديث البيانات
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">

        <DateRangeFilter
          fromDate={fromDate}
          toDate={toDate}
          onFromChange={setFromDate}
          onToChange={setToDate}
        />

        {/* Error */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            <p className="font-bold">تعذر تحميل لوحة التحكم</p>
            <p className="mt-2 break-words">{error}</p>

            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="mt-3 rounded-lg bg-red-100 px-4 py-2 font-semibold hover:bg-red-200"
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && !data && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-36 animate-pulse rounded-2xl bg-slate-200"
              />
            ))}
          </div>
        )}

        {data && (
          <>
            <DashboardStats summary={data.summary} fromDate={fromDate} toDate={toDate} />

            <TopDebtors debtors={data.top_debtors} />

            <LatestOperations operations={data.latest_operations} />
          </>
        )}

        {/* Footer */}
        <footer className="pb-6 pt-2 text-center text-xs text-slate-400">
          مدير موزعي الإنترنت
        </footer>
      </div>
    </div>
  );
}
