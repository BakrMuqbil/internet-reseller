import SearchInput from "@/components/forms/search-input";
import CategoryIcon from "@/components/categories/category-icon";
import { inputClass } from "@/components/forms/field-styles";
import type { CategoryStatus } from "@/lib/repositories/category.types";

interface CategoryFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: CategoryStatus | "all";
  onStatusChange: (value: CategoryStatus | "all") => void;
}

export default function CategoryFilters({ search, onSearchChange, statusFilter, onStatusChange }: CategoryFiltersProps) {
  return (
    <section className="rounded-2xl border border-[#E5EAF2] bg-white p-3.5 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder="ابحث عن اسم الفئة..."
          icon={<CategoryIcon name="search" />}
          inputClassName={inputClass} className="min-w-0 flex-1"
        />

        <select
          value={statusFilter}
          onChange={(event) =>
            onStatusChange(
              event.target.value as CategoryStatus | "all",
            )
          }
          className={`${inputClass} sm:w-44`}
          aria-label="تصفية حسب الحالة"
        >
          <option value="all">جميع الحالات</option>
          <option value="active">النشطة فقط</option>
          <option value="inactive">المتوقفة فقط</option>
        </select>
      </div>
    </section>
  );
}
