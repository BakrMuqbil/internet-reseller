interface DateRangeFilterProps {
  fromDate: string;
  toDate: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
}

export default function DateRangeFilter({ fromDate, toDate, onFromChange, onToChange }: DateRangeFilterProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-bold text-slate-900">
            فترة العمليات
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            حدد الفترة لعرض إحصائيات النشاط
          </p>
        </div>

        <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
          تصفية حسب التاريخ
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-xs font-semibold text-slate-500">
            من تاريخ
          </span>
          <input
            type="date"
            value={fromDate}
            max={toDate}
            onChange={(event) => onFromChange(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-xs font-semibold text-slate-500">
            إلى تاريخ
          </span>
          <input
            type="date"
            value={toDate}
            min={fromDate}
            onChange={(event) => onToChange(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </label>
      </div>
    </section>
  );
}
