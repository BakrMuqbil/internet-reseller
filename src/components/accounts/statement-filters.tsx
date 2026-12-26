import SectionHeader from "@/components/accounts/section-header";
import type { AccountBalance } from "@/lib/repositories/account.types";

const INPUT_CLASS =
  "min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-3 text-sm text-[#17243B] outline-none transition focus:border-[#2864D8] focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:opacity-60";

type StatementFiltersProps = {
  balances: AccountBalance[];
  selectedReseller: string;
  loading: boolean;
  onResellerChange: (value: string) => void;
  onSubmit: () => void;
};

export default function StatementFilters({
  balances,
  selectedReseller,
  loading,
  onResellerChange,
  onSubmit,
}: StatementFiltersProps) {
  return (
    <div className="space-y-4">
      <SectionHeader
        title="كشف حساب نقطة بيع"
        description="اختر نقطة البيع لعرض جميع حركاتها المالية."
      />

      <div className="max-w-xl">
        <label
          htmlFor="account-reseller"
          className="mb-2 block text-sm font-bold text-slate-700"
        >
          نقطة البيع
        </label>

        <select
          id="account-reseller"
          value={selectedReseller}
          onChange={(event) => onResellerChange(event.target.value)}
          disabled={loading}
          className={INPUT_CLASS}
        >
          <option value="">اختر نقطة البيع</option>
          {balances.map((item) => (
            <option key={item.reseller_id} value={item.reseller_id}>
              {item.reseller_name}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={loading || !selectedReseller}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        عرض كشف الحساب
      </button>
    </div>
  );
}
