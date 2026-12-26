import StoreIcon from "@/components/resellers/store-icon";
import ResellerCard from "@/components/resellers/reseller-card";
import ResellerTable from "@/components/resellers/reseller-table";
import type { Reseller } from "@/lib/repositories/reseller.types";

interface ResellerListProps {
  resellers: Reseller[];
  loading: boolean;
  canAddFirst: boolean;
  onAdd: () => void;
  onEdit: (reseller: Reseller) => void;
  onToggle: (reseller: Reseller) => void;
  updatingStatusId?: number | null;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}

export default function ResellerList({ resellers, loading, canAddFirst, onAdd, onEdit, onToggle, updatingStatusId = null, hasMore = false, loadingMore = false, onLoadMore }: ResellerListProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E5EAF2] bg-white shadow-[0_3px_12px_rgba(31,52,86,0.04)]">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5">
        <div>
          <h2 className="font-bold text-slate-800">قائمة نقاط البيع</h2>
          <p className="mt-1 text-xs text-slate-400">
            {resellers.length} نقطة بيع معروضة
          </p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#2864D8]">
          <StoreIcon name="store" />
        </span>
      </div>

      {loading ? (
        <div className="space-y-3 p-4">
          {[1, 2, 3].map((item) => (
            <div key={item} className="animate-pulse rounded-xl border border-slate-100 p-4">
              <div className="h-4 w-1/3 rounded bg-slate-100" />
              <div className="mt-3 h-3 w-2/3 rounded bg-slate-100" />
              <div className="mt-4 h-8 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : resellers.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <StoreIcon name="store" />
          </span>
          <p className="mt-4 font-bold text-slate-700">
            لا توجد نقاط بيع لعرضها
          </p>
          <p className="mt-2 text-sm text-slate-400">
            أضف نقطة بيع جديدة أو غيّر خيارات البحث.
          </p>
          {canAddFirst && (
            <button
              type="button"
              onClick={onAdd}
              className="mt-5 rounded-xl bg-[#2864D8] px-5 py-2.5 text-sm font-bold text-white"
            >
              إضافة أول نقطة بيع
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 p-3 sm:hidden">
            {resellers.map((reseller) => (
              <ResellerCard key={reseller.id} reseller={reseller} onEdit={onEdit} onToggle={onToggle} busy={updatingStatusId !== null} />
            ))}
          </div>

          {/* Desktop Table */}
          <ResellerTable resellers={resellers} onEdit={onEdit} onToggle={onToggle} updatingStatusId={updatingStatusId} />
        </>
      )}
      {!loading && hasMore && (
        <div className="border-t border-slate-100 p-3">
          <button type="button" onClick={onLoadMore} disabled={loadingMore} className="min-h-11 w-full rounded-xl border border-slate-200 text-sm font-bold text-[#2864D8] hover:bg-blue-50 disabled:opacity-50">
            {loadingMore ? "جارٍ تحميل المزيد..." : "تحميل 50 نقطة بيع إضافية"}
          </button>
        </div>
      )}
    </section>
  );
}
