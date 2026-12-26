/** تحقق مشترك بين الخدمات. رسائل الأخطاء تبقى في كل خدمة. */
export const isPositiveId = (value: number): boolean =>
  Number.isInteger(value) && value > 0;

export function assertPositiveId(value: number, message: string): void {
  if (!isPositiveId(value)) throw new Error(message);
}

/** نص اختياري: يُقص، والفارغ يصبح null. */
export const optionalText = (value?: string | null): string | null =>
  value?.trim() || null;
