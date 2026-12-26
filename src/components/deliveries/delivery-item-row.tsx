import Icon from "@/components/deliveries/delivery-icon";
import { formatMoney } from "@/components/deliveries/format";
import { UI_CLASSES } from "@/components/deliveries/styles";
import type { CategoryOption, DeliveryFormItem } from "@/components/deliveries/types";

interface DeliveryItemRowProps {
  item: DeliveryFormItem;
  index: number;
  categories: CategoryOption[];
  category: CategoryOption | undefined;
  saving: boolean;
  isOnly: boolean;
  onRemove: (rowId: string) => void;
  onUpdate: (rowId: string, field: "category_id" | "quantity", value: number) => void;
}

export default function DeliveryItemRow({ item, index, categories, category, saving, isOnly, onRemove, onUpdate }: DeliveryItemRowProps) {
  const subtotal = category ? category.wholesale_price * item.quantity : 0;

  return (
    <div
      
      className="rounded-xl border border-[#E8EDF5] bg-[#FAFBFD] p-3.5 sm:p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500">
          البند {index + 1}
        </span>

        <button
          type="button"
          onClick={() => onRemove(item.rowId)}
          disabled={saving || isOnly}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-30"
        >
          <Icon name="trash" />
          حذف
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={UI_CLASSES.label}>فئة الكرت *</label>
          <select
            value={item.category_id || ""}
            onChange={(event) =>
              onUpdate(
                item.rowId,
                "category_id",
                Number(event.target.value),
              )
            }
            disabled={saving}
            className={UI_CLASSES.input}
          >
            <option value="">اختر فئة الكرت</option>
            {categories.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={UI_CLASSES.label}>الكمية *</label>
          <input
            type="number"
            min="1"
            step="1"
            value={item.quantity}
            onChange={(event) =>
              onUpdate(
                item.rowId,
                "quantity",
                Number(event.target.value),
              )
            }
            disabled={saving}
            className={UI_CLASSES.input}
          />
        </div>

        <div>
          <label className={UI_CLASSES.label}>سعر الجملة</label>
          <div
            className={`${UI_CLASSES.input} bg-slate-50 font-semibold text-slate-600`}
          >
            {category
              ? formatMoney(category.wholesale_price)
              : "سيظهر بعد اختيار الفئة"}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-3">
        <span className="text-xs font-semibold text-slate-600">
          إجمالي البند
        </span>
        <span className="font-extrabold text-[#2864D8]">
          {formatMoney(subtotal)}
        </span>
      </div>
    </div>
  );
}
