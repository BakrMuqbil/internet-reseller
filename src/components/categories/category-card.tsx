import CategoryIcon from "@/components/categories/category-icon";
import { formatMoney } from "@/lib/utils/format";
import type { CardCategory } from "@/lib/repositories/category.types";

interface CategoryCardProps {
  category: CardCategory;
  onEdit: (category: CardCategory) => void;
  onToggle: (category: CardCategory) => void;
  busy?: boolean;
}

export default function CategoryCard({ category, onEdit, onToggle, busy = false }: CategoryCardProps) {
  return (
    <article
      className="rounded-2xl border border-[#E8EDF5] bg-white p-4 transition duration-200 hover:border-blue-200 hover:shadow-[0_5px_18px_rgba(31,75,145,0.07)] sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#2864D8]">
            <CategoryIcon name="category" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-bold text-slate-800">
              {category.name}
            </h3>
            {category.face_value !== null && (
              <p className="mt-1 text-xs text-slate-500">
                القيمة الاسمية: {formatMoney(category.face_value)}
              </p>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            category.status === "active"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-700"
          }`}
        >
          {category.status === "active" ? "نشطة" : "متوقفة"}
        </span>
      </div>

      <div className="my-4 grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-[#EDF3FF] p-3">
          <p className="text-[11px] font-medium text-slate-500">
            سعر الجملة
          </p>
          <p className="mt-1 break-words text-sm font-extrabold text-[#2864D8]">
            {formatMoney(category.wholesale_price)}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-[11px] font-medium text-slate-500">
            سعر التجزئة
          </p>
          <p className="mt-1 break-words text-sm font-extrabold text-slate-700">
            {category.retail_price !== null
              ? formatMoney(category.retail_price)
              : "غير محدد"}
          </p>
        </div>
      </div>

      {category.description && (
        <p className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500">
          {category.description}
        </p>
      )}

      <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => onEdit(category)}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
        >
          <CategoryIcon name="edit" />
          تعديل
        </button>

        <button
          type="button"
          onClick={() => onToggle(category)}
          disabled={busy}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-bold transition ${
            category.status === "active"
              ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          }`}
        >
          {category.status === "active"
            ? "إيقاف الفئة"
            : "تفعيل الفئة"}
        </button>
      </div>
    </article>
  );
}
