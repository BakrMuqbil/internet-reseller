import { formatMoney as formatAmount } from "@/lib/utils/format";

export function formatMoney(value: number): string {
  return formatAmount(value, { locale: "ar-YE" });
}
