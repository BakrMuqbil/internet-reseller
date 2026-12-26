import type { ChangeEvent, RefObject } from "react";

import type { BackupPreview } from "@/lib/backup/backup.types";
import BackupSummary from "./backup-summary";

export interface SelectedBackup {
  name: string;
  size: number;
  content: string;
  preview: BackupPreview;
}

interface RestoreBackupCardProps {
  inputRef: RefObject<HTMLInputElement | null>;
  selected: SelectedBackup | null;
  disabled: boolean;
  onSelect: (event: ChangeEvent<HTMLInputElement>) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function RestoreBackupCard({ inputRef, selected, disabled, onSelect, onConfirm, onCancel }: RestoreBackupCardProps) {
  return (
    <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-bold">استعادة نسخة احتياطية</h2>

        <p className="mt-2 text-sm leading-7 text-gray-500">
          اختر ملف JSON من الهاتف. يُفحص الملف أولاً ولا تتغير أي بيانات قبل تأكيدك.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        onChange={onSelect}
        disabled={disabled}
        aria-label="اختيار ملف النسخة الاحتياطية"
        className="block w-full text-sm"
      />

      {selected && (
        <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/50 p-3">
          <dl className="space-y-1 text-sm">
            <div>
              <dt className="inline font-semibold">اسم الملف: </dt>
              <dd dir="ltr" className="inline-block break-all">{selected.name}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">الحجم: </dt>
              <dd className="inline">{(selected.size / 1024).toFixed(1)} كيلوبايت</dd>
            </div>
            <div>
              <dt className="inline font-semibold">تاريخ الإنشاء: </dt>
              <dd className="inline">
                {selected.preview.exportedAt
                  ? new Date(selected.preview.exportedAt).toLocaleString("ar-YE")
                  : "غير مسجل (صيغة قديمة)"}
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold">إصدار بنية القاعدة: </dt>
              <dd className="inline">{selected.preview.schemaVersion}</dd>
            </div>
          </dl>

          <BackupSummary summary={selected.preview.summary} />

          {selected.preview.warnings.length > 0 && (
            <ul className="list-inside list-disc rounded-lg bg-amber-50 p-3 text-sm leading-7 text-amber-800">
              {selected.preview.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}

          <p className="text-sm font-semibold leading-7 text-red-700">
            ستُستبدل كل بيانات التطبيق الحالية ببيانات هذا الملف. تُنشأ نسخة أمان منها أولاً.
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onConfirm}
              disabled={disabled}
              className="min-h-12 flex-1 rounded-lg bg-red-600 px-4 py-3 font-medium text-white disabled:opacity-60"
            >
              تأكيد الاستعادة
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={disabled}
              className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 py-3 font-medium disabled:opacity-60"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
