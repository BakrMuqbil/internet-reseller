import type { Reseller } from "@/lib/repositories/reseller.types";

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "نقداً",
  bank: "تحويل بنكي",
  other: "أخرى",
};

export function getPaymentMethodLabel(method: string | null): string {
  return method ? (PAYMENT_METHOD_LABELS[method] ?? "—") : "—";
}

export function validatePaymentForm(params: {
  resellerId: string;
  amount: string;
  reseller: Reseller | undefined;
}): { error: string | null; parsedAmount: number } {
  const { resellerId, amount, reseller } = params;
  const parsedAmount = Number(amount);

  if (!resellerId) {
    return { error: "يرجى اختيار نقطة البيع.", parsedAmount };
  }

  if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) {
    return { error: "يرجى إدخال مبلغ صحيح أكبر من صفر.", parsedAmount };
  }

  if (!reseller) {
    return {
      error: "نقطة البيع المحددة غير موجودة أو غير نشطة.",
      parsedAmount,
    };
  }

  return { error: null, parsedAmount };
}
