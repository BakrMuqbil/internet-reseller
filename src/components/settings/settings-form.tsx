import type { AppSettings } from "@/lib/repositories/settings.types";
import type { FormEvent } from "react";

interface SettingsFormProps {
  settings: AppSettings;
  saving: boolean;
  error: string;
  success: string;
  onFieldChange: (field: keyof AppSettings, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function SettingsForm({ settings, saving, error, success, onFieldChange, onSubmit }: SettingsFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
    >
      <div>
        <label
          htmlFor="shop_name"
          className="mb-2 block text-sm font-medium"
        >
          اسم النشاط
        </label>
        <input
          id="shop_name"
          type="text"
          value={settings.shop_name}
          onChange={(event) =>
            onFieldChange("shop_name", event.target.value)
          }
          required
          className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
          placeholder="اسم نقطة بيع كروت الإنترنت"
        />
      </div>

      <div>
        <label
          htmlFor="currency"
          className="mb-2 block text-sm font-medium"
        >
          العملة
        </label>
        <input
          id="currency"
          type="text"
          value={settings.currency}
          onChange={(event) =>
            onFieldChange("currency", event.target.value)
          }
          required
          className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
          placeholder="ر.ي"
        />
      </div>

      <div>
        <label
          htmlFor="invoice_footer"
          className="mb-2 block text-sm font-medium"
        >
          ملاحظة أسفل الفاتورة
        </label>
        <textarea
          id="invoice_footer"
          value={settings.invoice_footer}
          onChange={(event) =>
            onFieldChange("invoice_footer", event.target.value)
          }
          maxLength={500}
          rows={4}
          className="w-full resize-y rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
          placeholder="شكراً لثقتكم بنا"
        />
        <p className="mt-1 text-xs text-gray-400">
          الحد الأقصى 500 حرف.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving ? "جارٍ الحفظ..." : "حفظ الإعدادات"}
      </button>
    </form>
  );
}
