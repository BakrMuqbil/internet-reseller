import { formatMoney, type MoneyLocale } from "@/lib/utils/format";

export default function MoneyDisplay({ value, locale, absolute }: { value: number; locale?: MoneyLocale; absolute?: boolean }) {
  return <>{formatMoney(value, { locale, absolute })}</>;
}
