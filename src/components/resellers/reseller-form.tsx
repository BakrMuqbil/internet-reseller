import { inputClass, labelClass } from "@/components/forms/field-styles";
import type { OpeningBalanceType, ResellerInput } from "@/lib/repositories/reseller.types";
import type { FormEvent } from "react";

interface ResellerFormProps {
  form: ResellerInput;
  editingId: number | null;
  saving: boolean;
  onFieldChange: (field: "name" | "contact_person" | "phone" | "address" | "notes", value: string) => void;
  onBalanceTypeChange: (value: OpeningBalanceType) => void;
  onBalanceAmountChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

export default function ResellerForm({ form, editingId, saving, onFieldChange, onBalanceTypeChange, onBalanceAmountChange, onSubmit, onCancel }: ResellerFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className={labelClass}>اسم نقطة البيع *</label>
        <input
          required
          value={form.name ?? ""}
          onChange={(event) => onFieldChange("name", event.target.value)}
          placeholder="اسم نقطة البيع التجاري"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>اسم الشخص المسؤول</label>
         <input
          value={form.contact_person ?? ""}
          onChange={(event) => onFieldChange("contact_person", event.target.value)}
          placeholder="اسم المسؤول"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>رقم الهاتف</label>
        <input
          type="tel"
          value={form.phone ?? ""}
          onChange={(event) => onFieldChange("phone", event.target.value)}
          placeholder="رقم الهاتف"
          dir="ltr"
          className={`${inputClass} text-right`}
        />
      </div>

      <div>
        <label className={labelClass}>العنوان أو المنطقة</label>
        <input
          value={form.address ?? ""}
          onChange={(event) => onFieldChange("address", event.target.value)}
          placeholder="المنطقة أو العنوان"
          className={inputClass}
        />
      </div>

      {editingId === null && (
        <div className="space-y-4 rounded-2xl border border-blue-100 bg-[#F5F8FF] p-4">
          <div>
            <h3 className="font-bold text-slate-800">الرصيد الافتتاحي</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              أدخل الرصيد السابق لنقطة البيع عند بدء استخدام النظام.
            </p>
          </div>

          <div>
            <label className={labelClass}>نوع الرصيد</label>
            <select
              value={form.opening_balance_type ?? "none"}
              onChange={(event) => onBalanceTypeChange(event.target.value as OpeningBalanceType)}
              className={inputClass}
            >
              <option value="none">بدون رصيد</option><option value="debit">مدين - نقطة البيع عليه مبلغ</option>
              <option value="credit">دائن - للنقطة مبلغ لدينا</option>
            </select>
          </div>

          {form.opening_balance_type !== "none" && (
            <div>
              <label className={labelClass}>مبلغ الرصيد الافتتاحي (ريال يمني) *</label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={form.opening_balance_amount ? form.opening_balance_amount : ""}
                onChange={(event) => onBalanceAmountChange(event.target.value)}
                placeholder="أدخل المبلغ"
                className={inputClass}
              />
              <p className="mt-2 text-xs leading-5 text-slate-500">
                {form.opening_balance_type === "debit"
                  ? "سيُضاف المبلغ إلى مديونية نقطة البيع."
                  : "سيُسجل المبلغ كرصيد دائن لنقطة البيع."}
              </p>
            </div>
          )}
        </div>
      )}

      <div>
        <label className={labelClass}>ملاحظات</label>
        <textarea
          rows={3}
          value={form.notes ?? ""}
          onChange={(event) => onFieldChange("notes", event.target.value)}
          placeholder="ملاحظات إضافية..."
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
              : "إضافة نقطة البيع"}
        </button>
      </div>
    </form>
  );
}
