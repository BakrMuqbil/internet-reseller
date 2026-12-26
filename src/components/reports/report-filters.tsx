import type { Reseller } from "@/lib/repositories/reseller.types";

const INPUT_CLASS =
  "h-11 w-full rounded-xl border border-[#E5EAF2] bg-white px-3 text-sm text-[#17243B] outline-none transition focus:border-[#2864D8] focus:ring-2 focus:ring-blue-100";

interface ReportFiltersProps {
  fromDate: string;
  toDate: string;
  resellerId: string;
  resellers: Reseller[];
  loading: boolean;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onResellerChange: (value: string) => void;
  onApply: () => void;
  onReset: () => void;
}

export default function ReportFilters({ fromDate, toDate, resellerId, resellers, loading, onFromChange, onToChange, onResellerChange, onApply, onReset }: ReportFiltersProps) {
  return (
    <section className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-bold text-[#17243B]">
            تصفية التقارير
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            حدد الفترة ونقطة البيع المطلوبة.
          </p>
        </div>
        <span className="text-xl">⌕</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-[#526176]">من تاريخ</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => onFromChange(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-[#526176]">إلى تاريخ</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => onToChange(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-[#526176]">نقطة البيع</span>
          <select
            value={resellerId}
            onChange={(e) => onResellerChange(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">جميع نقاط البيع</option>
            {resellers.map((reseller) => (
              <option key={reseller.id} value={reseller.id}>
                {reseller.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={onApply}
          disabled={loading}
          className="h-10 rounded-xl bg-[#2864D8] px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
        >
          تطبيق الفلاتر
        </button>

        <button
          onClick={onReset}
          className="h-10 rounded-xl border border-[#E5EAF2] bg-white px-5 text-sm font-semibold text-[#526176] transition hover:bg-[#F7F9FC]"
        >
          إعادة ضبط
        </button>
      </div>
    </section>
  );
}
