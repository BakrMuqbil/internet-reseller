import CategoryIcon from "@/components/categories/category-icon";
import CategoryCard from "@/components/categories/category-card";
import type { CardCategory } from "@/lib/repositories/category.types";

interface CategoryListProps {
  categories: CardCategory[];
  loading: boolean;
  canAddFirst: boolean;
  onAdd: () => void;
  onEdit: (category: CardCategory) => void;
  onToggle: (category: CardCategory) => void;
  updatingStatusId?: number | null;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}

export default function CategoryList({ categories, loading, canAddFirst, onAdd, onEdit, onToggle, updatingStatusId = null, hasMore = false, loadingMore = false, onLoadMore }: CategoryListProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E5EAF2] bg-white shadow-[0_3px_12px_rgba(31,52,86,0.04)]">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5">
        <div>
          <h2 className="font-bold text-slate-800">
            قائمة الفئات
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {categories.length} فئة معروضة
          </p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#2864D8]">
          <CategoryIcon name="category" />
        </span>
      </div>

      {loading ? (
        <div className="space-y-3 p-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-xl border border-slate-100 p-4"
            >
              <div className="h-4 w-1/3 rounded bg-slate-100" />
              <div className="mt-3 h-3 w-2/3 rounded bg-slate-100" />
              <div className="mt-4 h-12 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <CategoryIcon name="category" />
          </span>
          <p className="mt-4 font-bold text-slate-700">
            لا توجد فئات لعرضها
          </p>
          <p className="mt-2 text-sm text-slate-400">
            أضف فئة جديدة أو غيّر خيارات البحث.
          </p>
          {canAddFirst && (
            <button
              type="button"
              onClick={onAdd}
              className="mt-5 rounded-xl bg-[#2864D8] px-5 py-2.5 text-sm font-bold text-white"
            >
              إضافة أول فئة
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:gap-4 sm:p-4 lg:grid-cols-3">
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} onEdit={onEdit} onToggle={onToggle} busy={updatingStatusId === category.id || updatingStatusId !== null} />
          ))}
        </div>
      )}
      {!loading && hasMore && (
        <div className="border-t border-slate-100 p-3">
          <button type="button" onClick={onLoadMore} disabled={loadingMore} className="min-h-11 w-full rounded-xl border border-slate-200 text-sm font-bold text-[#2864D8] hover:bg-blue-50 disabled:opacity-50">
            {loadingMore ? "جارٍ تحميل المزيد..." : "تحميل 50 فئة إضافية"}
          </button>
        </div>
      )}
    </section>
  );
}
