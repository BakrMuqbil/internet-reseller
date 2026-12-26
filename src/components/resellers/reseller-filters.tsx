import SearchInput from "@/components/forms/search-input";
import StoreIcon from "@/components/resellers/store-icon";
import { inputClass } from "@/components/forms/field-styles";
import type { ResellerStatus } from "@/lib/repositories/reseller.types";

interface ResellerFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: ResellerStatus | "all";
  onStatusChange: (value: ResellerStatus | "all") => void;
}

export default function ResellerFilters({ search, onSearchChange, statusFilter, onStatusChange }: ResellerFiltersProps) {
  return (
    <section className="rounded-2xl border border-[#E5EAF2] bg-white p-3.5 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder="ابحث باسم نقطة البيع أو رقم الهاتف..."
          icon={<StoreIcon name="search" />}
          inputClassName={inputClass} className="min-w-0 flex-1"
        />

        <select
          value={statusFilter}
          onChange={(event) => onStatusChange(event.target.value as ResellerStatus | "all")}
          className={`${inputClass} sm:w-44`}
          aria-label="تصفية حسب الحالة"
        >
          <option value="all">جميع الحالات</option>
          <option value="active">النشطة فقط</option>
          <option value="inactive">الموقوفة فقط</option>
        </select>
      </div>
    </section>
  );
}
