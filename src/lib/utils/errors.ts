/** يعرض رسائل التطبيق العربية كما هي، ويستبدل الأخطاء التقنية برسالة مفهومة. */
export function errorText(error: unknown, fallback: string): string {
  if (error instanceof Error && /[\u0600-\u06FF]/.test(error.message)) return error.message;
  console.error(error);
  return fallback;
}
