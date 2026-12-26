import type { DeliveryFormItem } from "@/components/deliveries/types";

export function validateDeliveryForm(params: {
  resellerId: string;
  documentDate: string;
  items: DeliveryFormItem[];
  totalAmount: number;
}): string | null {
  const { resellerId, documentDate, items, totalAmount } = params;

  if (!resellerId) return "يرجى اختيار نقطة البيع.";
  if (!documentDate) return "يرجى تحديد تاريخ التسليم.";
  if (items.some((item) => !item.category_id)) {
    return "يرجى اختيار فئة لكل بند.";
  }
  if (
    items.some(
      (item) => !Number.isInteger(item.quantity) || item.quantity <= 0,
    )
  ) {
    return "يجب أن تكون جميع الكميات أعداداً صحيحة أكبر من صفر.";
  }

  const selectedIds = items.map((item) => item.category_id);
  if (new Set(selectedIds).size !== selectedIds.length) {
    return "لا يمكن إضافة الفئة نفسها أكثر من مرة.";
  }

  if (totalAmount <= 0 || !Number.isSafeInteger(totalAmount)) {
    return "إجمالي السند غير صحيح.";
  }

  return null;
}
