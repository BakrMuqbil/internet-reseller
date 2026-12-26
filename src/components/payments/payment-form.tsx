import { UI_CLASSES } from "@/components/payments/styles";
import { formatMoney } from "@/lib/utils/format";
import type { Reseller } from "@/lib/repositories/reseller.types";
import type { FormEvent } from "react";

interface PaymentFormProps {
  resellers: Reseller[];
  resellerId: string;
  paymentDate: string;
  amount: string;
  paymentMethod: string;
  notes: string;
  saving: boolean;
  loading: boolean;
  onResellerChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onAmountChange: (value: string) => void;
  onMethodChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

export default function PaymentForm({ resellers, resellerId, paymentDate, amount, paymentMethod, notes, saving, loading, onResellerChange, onDateChange, onAmountChange, onMethodChange, onNotesChange, onSubmit, onClose }: PaymentFormProps) {
  const numericAmount = Number(amount);
  const isValidAmountPreview = numericAmount > 0 && Number.isSafeInteger(numericAmount);

  return (
    <form
      id="new-payment-form"
      onSubmit={onSubmit}
      className={`${UI_CLASSES.card} scroll-mt-4 space-y-5 p-4 sm:p-6`}
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800">
            تسجيل تحصيل جديد
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            أدخل بيانات المبلغ المستلم من نقطة البيع
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق النموذج"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF3FF] text-lg font-bold text-[#2864D8] transition hover:bg-blue-100"
        >
          ×
        </button>
      </div>

      {/* Basic Information */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-700">
          بيانات التحصيل
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={UI_CLASSES.label}>نقطة البيع *</label>
            <select
              value={resellerId}
              onChange={(event) => onResellerChange(event.target.value)}
              required
              disabled={saving || loading}
              className={UI_CLASSES.input}
            >
              <option value="">اختر نقطة البيع</option>
              {resellers.map((reseller) => (
                <option key={reseller.id} value={reseller.id}>
                  {reseller.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={UI_CLASSES.label}>تاريخ التحصيل *</label>
            <input
              type="date"
              value={paymentDate}
              onChange={(event) => onDateChange(event.target.value)}
              required
              disabled={saving}
              className={UI_CLASSES.input}
            />
          </div>
        </div>
      </section>

      {/* Payment Details */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-700">
          تفاصيل المبلغ
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={UI_CLASSES.label}>مبلغ التحصيل (ر.ي) *</label>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={amount}
              onChange={(event) => onAmountChange(event.target.value)}
              required
              disabled={saving}
              placeholder="أدخل المبلغ"
              className={UI_CLASSES.input}
            />

            {isValidAmountPreview && (
              <p className="mt-2 text-sm font-semibold text-blue-700">
                المبلغ: {formatMoney(numericAmount)}
              </p>
            )}
          </div>

          <div>
            <label className={UI_CLASSES.label}>طريقة الدفع</label>
            <select
              value={paymentMethod}
              onChange={(event) => onMethodChange(event.target.value)}
              disabled={saving}
              className={UI_CLASSES.input}
            >
              <option value="">غير محددة</option>
              <option value="cash">نقداً</option>
              <option value="bank">تحويل بنكي</option>
              <option value="other">أخرى</option>
            </select>
          </div>
        </div>
      </section>

      {/* Notes */}
      <section>
        <label className={UI_CLASSES.label}>ملاحظات</label>
        <textarea
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          disabled={saving}
          rows={3}
          placeholder="أضف ملاحظات اختيارية للتحصيل..."
          className={`${UI_CLASSES.input} resize-y`}
        />
      </section>

      {/* Credit Balance Notice */}
      <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-700">
          !
        </span>
        <p className="text-xs leading-6 text-amber-800">
          إذا تجاوز مبلغ التحصيل الدين المستحق على نقطة البيع، يتحول
          المبلغ الزائد إلى رصيد دائن لصالح نقطة البيع.
        </p>
      </div>

      {/* Submit */}
      <section className="rounded-2xl border border-blue-100 bg-[#F3F7FF] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">مبلغ التحصيل</p>
            <p className="mt-1 text-xl font-extrabold text-[#2864D8]">
              {formatMoney(numericAmount || 0)}
            </p>
          </div>

          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl font-bold text-[#2864D8] shadow-sm">
            ر.ي
          </span>
        </div>

        <button
          type="submit"
          disabled={saving || loading || resellers.length === 0}
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>✓</span>
          {saving
            ? "جارٍ تسجيل التحصيل..."
            : "تسجيل واعتماد التحصيل"}
        </button>
      </section>

      {resellers.length === 0 && !loading && (
        <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-700">
          لا توجد نقاط بيع نشطة. أضف نقطة بيع أو فعّل إحدى نقاط البيع أولاً.
        </p>
      )}
    </form>
  );
}
