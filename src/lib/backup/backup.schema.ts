import { LATEST_SCHEMA_VERSION } from "@/lib/database/migrations";

export type BackupTables = Record<string, Record<string, unknown>[]>;
export type BackupUpgrader = (tables: BackupTables) => BackupTables;

/**
 * سياسة الإصدارات: تُستعاد النسخة إذا كان إصدارها هو الحالي، أو وُجدت سلسلة
 * محولات كاملة منه إلى الحالي. المفتاح هو الإصدار المصدر (1 يحول إلى 2).
 * عند إضافة migration جديدة أضف محولها هنا مع اختباره، وإلا تُرفض النسخ الأقدم.
 */
const UPGRADERS: Readonly<Record<number, BackupUpgrader>> = {};

export function upgradeBackupTables(
  tables: BackupTables,
  from: number,
  latest: number = LATEST_SCHEMA_VERSION,
  upgraders: Readonly<Record<number, BackupUpgrader>> = UPGRADERS,
): BackupTables {
  if (!Number.isInteger(from) || from < 1) {
    throw new Error("إصدار بنية قاعدة البيانات في النسخة غير صالح.");
  }

  if (from > latest) {
    throw new Error(
      `هذه النسخة أنشئت بإصدار أحدث من التطبيق (بنية ${from}). حدّث التطبيق ثم أعد المحاولة.`,
    );
  }

  let result = tables;

  for (let version = from; version < latest; version++) {
    const upgrade = upgraders[version];

    if (!upgrade) {
      throw new Error(`لا يمكن استعادة نسخة بإصدار البنية ${from}: غير مدعوم.`);
    }

    result = upgrade(result);
  }

  return result;
}
