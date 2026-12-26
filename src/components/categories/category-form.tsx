import { inputClass, labelClass } from "@/components/forms/field-styles";
import type { CategoryInput } from "@/lib/repositories/category.types";
import type { FormEvent } from "react";

interface CategoryFormProps {
  form: CategoryInput;
  editingId: number | null;
  saving: boolean;
  onFieldChange: (field: keyof CategoryInput, value: string | number | null) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

export default function CategoryForm({ form, editingId, saving, onFieldChange, onSubmit, onCancel }: CategoryFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className={labelClass}>
          اسم الفئة *
        </label>
        <input
          required
          value={form.name}
          onChange={(event) =>
            onFieldChange("name", event.target.value)
          }
          placeholder="مثال: كرت 1000"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>
          القيمة الاسمية للكرت
        </label>
        <input
          type="number"
          min="0"
          step="1"
          value={form.face_value ?? ""}
          onChange={(event) =>
            onFieldChange(
              "face_value",
              event.target.value === ""
                ? null
                : Number(event.target.value),
            )
          }
          placeholder="اختياري"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>
          سعر الجملة المعتمد *
        </label>
         <input
          required
          type="number"
          min="1"
          step="1"
          value={
            form.wholesale_price === 0
              ? ""
              : form.wholesale_price
          }
          onChange={(event) =>
            onFieldChange(
              "wholesale_price",
              event.target.value === ""
                ? 0
                : Number(event.target.value),
            )
          }
          placeholder="بالريال اليمني"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>
          سعر التجزئة
        </label>
        <input
          type="number"
          min="0"
          step="1"
          value={form.retail_price ?? ""}
          onChange={(event) =>
            onFieldChange(
              "retail_price",
              event.target.value === ""
                ? null
                : Number(event.target.value),
            )
          }
          placeholder="اختياري"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>
          الوصف أو مدة الكرت
        </label>
        <textarea
          rows={3}
          value={form.description ?? ""}
          onChange={(event) =>
            onFieldChange("description", event.target.value)
          }
          placeholder="مثال: صلاحية 24 ساعة..."
          className={`${inputClass} resize-y`}
        />
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          إلغاء
        </button>
          <button
          type="submit"
          disabled={saving}
          className="flex-1 rounded-xl bg-[#2864D8] px-4 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving
            ? "جارٍ الحفظ..."
            : editingId !== null
              ? "حفظ التعديلات"
              : "إضافة الفئة"}
        </button>
      </div>
    </form>
  );
}
