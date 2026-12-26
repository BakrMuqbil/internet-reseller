/**
 * محول لصيغة exportToJson("full") في @capacitor-community/sqlite 9 و
 * jeep-sqlite 2.8. لا يستخدم importFromJson لأنها تحذف ملف القاعدة على Android.
 */
const DATABASE_NAMES = [
  "internet_reseller_manager",
  "internet_reseller_managerSQLite",
];

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  !!value && typeof value === "object" && !Array.isArray(value);

export function isLegacyExport(payload: Json): boolean {
  return "expData" in payload || ("database" in payload && "mode" in payload);
}

export function convertLegacyExport(
  payload: Json,
  knownTables: readonly string[],
): Record<string, Json[]> {
  if ("expData" in payload || payload.encrypted === true) {
    throw new Error("النسخ القديمة المشفرة غير مدعومة.");
  }

  if (!DATABASE_NAMES.includes(String(payload.database))) {
    throw new Error("هذه النسخة تخص قاعدة بيانات أخرى.");
  }

  // version هنا هو إصدار اتصال الإضافة وليس إصدار البنية.
  if (payload.mode !== "full" || payload.version !== 1 || !Array.isArray(payload.tables)) {
    throw new Error("تُدعم فقط النسخ القديمة الكاملة (full) من الإصدار 1.");
  }

  const result: Record<string, Json[]> = {};

  for (const table of payload.tables as unknown[]) {
    if (!isObject(table) || !Array.isArray(table.schema)) {
      throw new Error("بنية جدول غير صالحة في النسخة القديمة.");
    }

    const name = String(table.name);

    if (name === "android_metadata") continue;

    if (!knownTables.includes(name) || name in result) {
      throw new Error(`جدول غير معروف أو مكرر في النسخة: ${name}`);
    }

    // المكتبة تصدر قيود CHECK على مستوى الجدول كأنها عمود اسمه CHECK.
    const columns = (table.schema as unknown[]).flatMap((entry) =>
      isObject(entry) && typeof entry.column === "string" && entry.column !== "CHECK"
        ? [entry.column]
        : [],
    );
    const values = table.values ?? [];

    if (!Array.isArray(values)) {
      throw new Error(`بيانات جدول ${name} غير صالحة.`);
    }

    result[name] = values.map((row: unknown) => {
      // صف أقصر من الأعمدة يعني أن قيمة سقطت أثناء التصدير.
      if (!Array.isArray(row) || row.length !== columns.length) {
        throw new Error(`سجل غير مكتمل في جدول ${name}.`);
      }

      return Object.fromEntries(columns.map((column, i) => [column, row[i]]));
    });
  }

  return result;
}
