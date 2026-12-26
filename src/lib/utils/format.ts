export type MoneyLocale = "en-US" | "ar-YE";
export type DateVariant = "ar-numeric" | "ar-short" | "en-short";

export interface MoneyOptions {
  locale?: MoneyLocale;
  absolute?: boolean;
  currency?: string;
}

export function formatMoney(value: number, { locale = "en-US", absolute = false, currency = "ر.ي" }: MoneyOptions = {}): string {
  return `${(absolute ? Math.abs(value) : value).toLocaleString(locale)} ${currency}`;
}

const DATE_FORMATS: Record<DateVariant, { locale: string; options?: Intl.DateTimeFormatOptions }> = {
  "ar-numeric": { locale: "ar-YE" },
  "ar-short": { locale: "ar", options: { year: "numeric", month: "short", day: "numeric" } },
  "en-short": { locale: "en-US", options: { year: "numeric", month: "short", day: "numeric" } },
};

/** يفسر YYYY-MM-DD كتاريخ محلي (دون تحويل UTC). */
export function formatLocalDate(value: string, variant: DateVariant = "ar-numeric", empty = "—"): string {
  if (!value) return empty;
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  const { locale, options } = DATE_FORMATS[variant];
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(locale, options);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}
