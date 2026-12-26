import DateDisplay from "@/components/data-display/date-display";
import { formatMoney, formatNumber } from "@/lib/utils/format";
import type { DashboardOverview } from "@/lib/repositories/dashboard/dashboard.types";
import DashboardStatCard from "@/components/dashboard/dashboard-stat-card";
import SectionTitle from "@/components/dashboard/section-title";

interface DashboardStatsProps {
  summary: DashboardOverview["summary"];
  fromDate: string;
  toDate: string;
}

export default function DashboardStats({ summary, fromDate, toDate }: DashboardStatsProps) {
  return (
    <>
      {/* Financial balances */}
      <section className="space-y-4">
        <SectionTitle
          title="الأرصدة المالية"
          description="الوضع المالي الحالي لجميع نقاط البيع"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DashboardStatCard
            title="إجمالي المبالغ المستحقة"
            value={formatMoney(summary.total_receivables)}
            description="إجمالي الديون المستحقة على نقاط البيع"
            icon="↗"
            theme="bg-red-50 text-red-600"
            href="/accounts"
          />

          <DashboardStatCard
            title="إجمالي الأرصدة الدائنة"
            value={formatMoney(summary.total_payables)}
            description="إجمالي الأرصدة لصالح نقاط البيع"
            icon="↙"
            theme="bg-emerald-50 text-emerald-600"
            href="/accounts"
          />
        </div>
      </section>

      {/* Activity */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <SectionTitle
            title="النشاط التشغيلي"
            description="إحصائيات العمليات خلال الفترة المحددة"
          />

          <span className="text-xs text-slate-400">
            <DateDisplay value={fromDate.slice(0, 10)} variant="en-short" empty="-" /> — <DateDisplay value={toDate.slice(0, 10)} variant="en-short" empty="-" />
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <DashboardStatCard
            title="نقاط البيع النشطة"
            value={formatNumber(summary.active_resellers)}
            description="عدد نقاط البيع المفعلة"
            icon="🏪"
            theme="bg-violet-50 text-violet-600"
            href="/resellers"
          />

          <DashboardStatCard
            title="إجمالي التسليمات"
            value={formatMoney(summary.period_deliveries)}
            description="قيمة سندات التسليم المعتمدة"
            icon="📦"
            theme="bg-blue-50 text-blue-600"
            href="/deliveries"
          />

          <DashboardStatCard
            title="إجمالي التحصيلات"
            value={formatMoney(summary.period_payments)}
            description="قيمة سندات التحصيل المعتمدة"
            icon="💰"
            theme="bg-emerald-50 text-emerald-600"
            href="/payments"
          />

          <DashboardStatCard
            title="إجمالي المرتجعات"
            value={formatMoney(summary.period_returns)}
            description="قيمة المرتجعات المعتمدة"
            icon="↩"
            theme="bg-orange-50 text-orange-600"
          />
        </div>
      </section>
    </>
  );
}
