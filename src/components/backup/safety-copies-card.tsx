import type { SafetyCopy } from "@/lib/backup/backup.storage";

interface SafetyCopiesCardProps {
  copies: SafetyCopy[];
  disabled: boolean;
  onRestore: (name: string) => void;
  onExport: (name: string) => void;
}

const copyDate = (name: string) => {
  const iso = name.replace(/^safety-(.{10}T\d\d)-(\d\d)-(\d\d)-(\d+Z)\.json$/, "$1:$2:$3.$4");
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? name : date.toLocaleString("ar-YE");
};

export default function SafetyCopiesCard({ copies, disabled, onRestore, onExport }: SafetyCopiesCardProps) {
  if (copies.length === 0) return null;

  return (
    <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-bold">نسخ الأمان التلقائية</h2>
        <p className="mt-2 text-sm leading-7 text-gray-500">
          بياناتك كما كانت قبل آخر محاولات الاستعادة. محفوظة داخل التطبيق وتُحذف مع حذفه.
        </p>
      </div>

      <ul className="space-y-2">
        {copies.map((copy) => (
          <li key={copy.name} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
            <span>{copyDate(copy.name)}</span>
            <span className="flex gap-2">
              <button
                type="button"
                onClick={() => onRestore(copy.name)}
                disabled={disabled}
                className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 font-medium disabled:opacity-60"
              >
                استعادة
              </button>
              <button
                type="button"
                onClick={() => onExport(copy.name)}
                disabled={disabled}
                className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 font-medium disabled:opacity-60"
              >
                حفظ في الهاتف
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
