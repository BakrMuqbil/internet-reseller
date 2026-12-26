

interface CreateBackupCardProps {
  folder: string;
  creating: boolean;
  disabled: boolean;
  onCreate: () => void;
}

export default function CreateBackupCard({ folder, creating, disabled, onCreate }: CreateBackupCardProps) {
  return (
    <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-bold">
          إنشاء نسخة احتياطية
        </h2>

        <p className="mt-2 text-sm leading-7 text-gray-500">
          إنشاء ملف JSON يحتوي على بيانات قاعدة
          البيانات بالكامل، مع التحقق من سلامته.
        </p>
      </div>

      <div className="rounded-lg bg-blue-50 p-3 text-sm leading-7 text-blue-800">
        <p className="font-semibold">
          مكان الحفظ على Android:
        </p>
        <p dir="ltr" className="break-all text-left">
          Documents/{folder}/
        </p>
      </div>

      <button
        type="button"
        onClick={onCreate}
        disabled={disabled}
        className="w-full rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {creating
          ? "جارٍ إنشاء وحفظ النسخة..."
          : "إنشاء وحفظ نسخة احتياطية"}
      </button>
    </section>
  );
}
