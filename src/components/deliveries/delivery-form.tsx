import Icon from "@/components/deliveries/delivery-icon";
import DeliveryItemRow from "@/components/deliveries/delivery-item-row";
import { formatMoney } from "@/components/deliveries/format";
import { UI_CLASSES } from "@/components/deliveries/styles";
import type { CategoryOption, DeliveryFormItem, ResellerOption } from "@/components/deliveries/types";
import type { FormEvent } from "react";

interface DeliveryFormProps {
  resellers: ResellerOption[];
  categories: CategoryOption[];
  categoryMap: Map<number, CategoryOption>;
  resellerId: string;
  documentDate: string;
  notes: string;
  items: DeliveryFormItem[];
  totalAmount: number;
  selectedQuantity: number;
  saving: boolean;
  loading: boolean;
  canSubmit: boolean;
  onResellerChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onAddItem: () => void;
  onRemoveItem: (rowId: string) => void;
  onUpdateItem: (rowId: string, field: "category_id" | "quantity", value: number) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

export default function DeliveryForm({ resellers, categories, categoryMap, resellerId, documentDate, notes, items, totalAmount, selectedQuantity, saving, loading, canSubmit, onResellerChange, onDateChange, onNotesChange, onAddItem, onRemoveItem, onUpdateItem, onSubmit, onClose }: DeliveryFormProps) {
  return (
    <form
      id="new-delivery-form"
      onSubmit={onSubmit}
      className={`${UI_CLASSES.card} scroll-mt-4 space-y-5 p-4 sm:p-6`}
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800">
            إنشاء سند تسليم
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            اختر نقطة البيع وأضف فئات الكروت والكميات
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق النموذج"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200"
        >
          <Icon name="close" />
        </button>
      </div>

      {/* Basic Information */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-700">بيانات السند</h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={UI_CLASSES.label}>نقطة البيع *</label>
            <select
              required
              value={resellerId}
              onChange={(event) => onResellerChange(event.target.value)}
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
            <label className={UI_CLASSES.label}>تاريخ التسليم *</label>
            <input
              required
              type="date"
              value={documentDate}
              onChange={(event) => onDateChange(event.target.value)}
              disabled={saving}
              className={UI_CLASSES.input}
            />
          </div>
        </div>
      </section>

      {/* Delivery Items */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-800">بنود التسليم</h3>
            <p className="mt-1 text-xs text-slate-400">
              {items.length} بند في السند
            </p>
          </div>

          <button
            type="button"
            onClick={onAddItem}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
          >
            <Icon name="plus" />
            إضافة فئة
          </button>
        </div>

        {items.map((item, index) => (
          <DeliveryItemRow
            key={item.rowId}
            item={item}
            index={index}
            categories={categories}
            category={categoryMap.get(item.category_id)}
            saving={saving}
            isOnly={items.length === 1}
            onRemove={onRemoveItem}
            onUpdate={onUpdateItem}
          />
        ))}
      </section>

      {/* Notes */}
      <section>
        <label className={UI_CLASSES.label}>ملاحظات</label>
        <textarea
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          disabled={saving}
          rows={3}
          placeholder="أضف ملاحظات اختيارية للسند..."
          className={`${UI_CLASSES.input} resize-y`}
        />
      </section>

      {/* Total and Submit */}
      <section className="rounded-2xl border border-blue-100 bg-[#F3F7FF] p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-slate-500">إجمالي الكمية</p>
            <p className="mt-1 text-lg font-extrabold text-slate-800">
              {selectedQuantity}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">إجمالي السند</p>
            <p className="mt-1 break-words text-lg font-extrabold text-[#2864D8] sm:text-2xl">
              {formatMoney(totalAmount)}
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon name="check" />
          {saving ? "جارٍ اعتماد السند..." : "اعتماد وحفظ سند التسليم"}
        </button>
      </section>

      {resellers.length === 0 && !loading && (
        <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-700">
          لا توجد نقاط بيع نشطة. أضف نقطة بيع أو فعّل إحدى نقاط البيع أولاً.
        </p>
      )}

      {categories.length === 0 && !loading && (
        <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-700">
          لا توجد فئات كروت نشطة. أضف فئة أو فعّل إحدى الفئات أولاً.
        </p>
      )}
    </form>
  );
}
