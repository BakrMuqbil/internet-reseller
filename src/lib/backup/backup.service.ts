import type { SQLiteDBConnection } from "@capacitor-community/sqlite";

import { getDatabase, reopenDatabase, saveDatabase } from "@/lib/database";
import { DatabaseUnsafeError, runAtomically } from "@/lib/database/safety";
import { runExclusive } from "@/lib/database/transaction";
import { RESELLER_BALANCES_SQL } from "@/lib/repositories/balance.sql";

import {
  TABLES,
  TABLE_NAMES,
  parseBackup,
  serializeBackup,
  type BackupRow,
  type TableData,
  type TableName,
} from "./backup.format";
import { findDifference, findWarnings, summarize } from "./backup.integrity";
import { deleteSafetyCopy, pruneSafetyCopies, writeSafetyCopy } from "./backup.storage";
import type { BackupPreview, BackupResult, RestoreResult } from "./backup.types";

// إدراج الجداول الرئيسية قبل التابعة، والحذف بالعكس.
// schema_migrations لا تُحذف لأنها تخص إصدار بنية القاعدة.
const INSERT_ORDER: TableName[] = [
  "resellers",
  "card_categories",
  "deliveries",
  "delivery_items",
  "payments",
  "returns",
  "return_items",
  "account_transactions",
  "settings",
  "audit_logs",
];
const DELETE_ORDER = [...INSERT_ORDER].reverse();

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function rows(db: SQLiteDBConnection, sql: string): Promise<BackupRow[]> {
  return ((await db.query(sql)).values ?? []) as BackupRow[];
}

/** يقرأ الأعمدة المعروفة، ويذكر ما في القاعدة ولا تشمله النسخة. */
async function readDatabase(
  db: SQLiteDBConnection,
): Promise<{ tables: TableData; omitted: string[] }> {
  const tables = {} as TableData;
  const omitted: string[] = [];

  const existing = await rows(
    db,
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite^_%' ESCAPE '^';",
  );

  for (const { name } of existing) {
    if (!Object.hasOwn(TABLES, String(name)) && name !== "android_metadata") {
      omitted.push(`الجدول ${name}`);
    }
  }

  for (const table of TABLE_NAMES) {
    const columns: readonly string[] = TABLES[table];

    for (const column of await rows(db, `PRAGMA table_info("${table}");`)) {
      if (!columns.includes(String(column.name))) omitted.push(`العمود ${table}.${column.name}`);
    }

    const order = table === "settings" ? "key" : table === "schema_migrations" ? "version" : "id";
    const result = await rows(db, `SELECT * FROM "${table}" ORDER BY "${order}";`);

    tables[table] = result.map((row) =>
      Object.fromEntries(columns.map((column) => [column, row[column] ?? null])),
    );
  }

  return { tables, omitted };
}

/** يقارن القاعدة بالمتوقع: كل سجل، والأرصدة باستعلام التطبيق، والعلاقات. */
async function verifyDatabase(db: SQLiteDBConnection, expected: TableData): Promise<void> {
  const { tables } = await readDatabase(db);
  const difference = findDifference(expected, tables, TABLES, ["schema_migrations"]);

  if (difference) throw new Error(`فشل التحقق من البيانات المستعادة: ${difference}.`);

  const balances = summarize(expected).balances;
  const actual = await rows(db, RESELLER_BALANCES_SQL);

  if (
    actual.length !== expected.resellers.length ||
    actual.some((row) => Number(row.balance) !== balances[String(row.reseller_id)])
  ) {
    throw new Error("فشل التحقق: أرصدة نقاط البيع لا تطابق النسخة.");
  }

  if ((await rows(db, "PRAGMA foreign_key_check;")).length > 0) {
    throw new Error("فشل التحقق: توجد سجلات مرتبطة بسجلات غير موجودة.");
  }
}

/** يُستدعى داخل معاملة: يستبدل البيانات ثم يتحقق منها قبل الاعتماد. */
async function replaceData(db: SQLiteDBConnection, tables: TableData): Promise<void> {
  for (const table of DELETE_ORDER) {
    await db.execute(`DELETE FROM "${table}";`, false);
  }

  for (const table of INSERT_ORDER) {
    const columns: readonly string[] = TABLES[table];
    const statement =
      `INSERT INTO "${table}" (${columns.map((c) => `"${c}"`).join(", ")}) ` +
      `VALUES (${columns.map(() => "?").join(", ")});`;
    // القيد العكسي يشير إلى حركة أقدم، فيلزم الإدراج بترتيب الرقم.
    const ordered =
      table === "account_transactions"
        ? [...tables[table]].sort((a, b) => Number(a.id) - Number(b.id))
        : tables[table];

    for (const row of ordered) {
      await db.run(statement, columns.map((column) => row[column] ?? null), false);
    }
  }

  await verifyDatabase(db, tables);
}

const DRY_RUN = Symbol("dry-run");

/** يطبق النسخة فعلياً ثم يتراجع: دليل على أنه يمكن استخدامها. */
async function assertApplicable(db: SQLiteDBConnection, tables: TableData): Promise<void> {
  try {
    await runAtomically(db, async () => {
      await replaceData(db, tables);
      throw DRY_RUN;
    });
  } catch (error) {
    if (error !== DRY_RUN) throw error;
  }
}

/** ينشئ نسخة أمان ويتأكد من قراءتها وصلاحيتها وإمكانية تطبيقها. */
async function createSafetyCopy(db: SQLiteDBConnection) {
  let written: string | null = null;

  try {
    const { tables, omitted } = await readDatabase(db);

    if (omitted.length > 0) {
      throw new Error(`في القاعدة بيانات لا تشملها النسخة: ${omitted.join("، ")}.`);
    }

    const createdAt = new Date().toISOString();
    const name = `safety-${createdAt.replace(/[:.]/g, "-")}.json`;
    written = name;
    const stored = await writeSafetyCopy(name, serializeBackup(tables, createdAt));
    const parsed = parseBackup(stored);
    const difference = findDifference(tables, parsed.tables, TABLES);

    if (difference) throw new Error(difference);
    await assertApplicable(db, parsed.tables);

    return { name, tables };
  } catch (error) {
    if (error instanceof DatabaseUnsafeError) throw error;

    // نسخة لم تجتز التحقق لا تبقى: قد تُعرض كأنها سليمة أو تزيح نسخاً صالحة.
    if (written) {
      try {
        await deleteSafetyCopy(written);
      } catch (cleanupError) {
        console.warn("Failed to remove rejected safety copy:", cleanupError);
      }
    }

    throw new Error(
      `أُلغيت الاستعادة: تعذر إنشاء نسخة أمان صالحة من بياناتك الحالية. لم تتغير بياناتك.\n\nالسبب: ${message(error)}`,
      { cause: error },
    );
  }
}

/** بعد فشل لاحق للاعتماد: يعيد البيانات الأصلية من نسخة الأمان. */
async function rollBack(
  safety: { name: string; tables: TableData },
  cause: unknown,
): Promise<never> {
  try {
    const db = await getDatabase();
    await runAtomically(db, () => replaceData(db, safety.tables));
    await saveDatabase();
  } catch (error) {
    if (error instanceof DatabaseUnsafeError) throw error;

    throw new Error(
      `فشلت الاستعادة، وتعذر تأكيد إعادة البيانات الأصلية.\n\nلا تُدخل أي عملية. أغلق التطبيق وافتحه ثم راجع البيانات. نسخة الأمان محفوظة باسم ${safety.name} ويمكن استعادتها من هذه الصفحة.\n\nالسبب: ${message(cause)}\nخطأ الإعادة: ${message(error)}`,
      { cause: error },
    );
  }

  throw new Error(
    `فشلت الاستعادة، وأُعيدت بياناتك الأصلية.\n\nالسبب: ${message(cause)}`,
    { cause },
  );
}

async function performRestore(incoming: TableData): Promise<RestoreResult> {
  const db = await getDatabase();
  const safety = await createSafetyCopy(db);

  try {
    await runAtomically(db, () => replaceData(db, incoming));
  } catch (error) {
    if (error instanceof DatabaseUnsafeError) throw error;

    throw new Error(
      `فشلت استعادة النسخة الاحتياطية، ولم تتغير بياناتك.\n\nالسبب: ${message(error)}`,
      { cause: error },
    );
  }

  try {
    await saveDatabase();
    // إعادة الفتح تثبت أن القاعدة المحفوظة تُقرأ، ثم يُعاد التحقق منها.
    await verifyDatabase(await reopenDatabase(), incoming);
  } catch (error) {
    if (error instanceof DatabaseUnsafeError) throw error;
    await rollBack(safety, error);
  }

  try {
    await pruneSafetyCopies();
  } catch (error) {
    console.warn("Failed to prune safety copies:", error);
  }

  return {
    success: true,
    message: "تمت استعادة النسخة الاحتياطية والتحقق منها بنجاح.",
    safetyCopy: safety.name,
    before: summarize(safety.tables),
    after: summarize(incoming),
    warnings: findWarnings(incoming),
  };
}

let restoring = false;

export class BackupService {
  /** ينشئ نسخة أمان كاملة ومتحققاً منها قبل العمليات التدميرية. */
  async createSafetySnapshot(): Promise<{ name: string }> {
    return runExclusive(async () => {
      const db = await getDatabase();
      const safety = await createSafetyCopy(db);
      return { name: safety.name };
    });
  }

  /** يفحص الملف دون لمس قاعدة البيانات، ويرمي خطأ عند عدم صلاحيته. */
  inspectBackup(content: string): BackupPreview {
    const { exportedAt, schemaVersion, legacy, tables } = parseBackup(content);

    return {
      exportedAt,
      schemaVersion,
      legacy,
      summary: summarize(tables),
      warnings: findWarnings(tables),
    };
  }

  validateBackup(content: string): void {
    this.inspectBackup(content);
  }

  async createBackup(): Promise<BackupResult> {
    const { tables, omitted, orphans } = await runExclusive(async () => {
      const db = await getDatabase();
      return {
        ...(await readDatabase(db)),
        orphans: (await rows(db, "PRAGMA foreign_key_check;")).length,
      };
    });

    const createdAt = new Date().toISOString();
    const content = serializeBackup(tables, createdAt);
    const warnings = findWarnings(tables);

    if (omitted.length > 0) {
      warnings.push(`لا تشمل النسخة: ${omitted.join("، ")}.`);
    }

    // التحقق من الملف الناتج نفسه. عند وجود خلل في البيانات يبقى التصدير
    // متاحاً (أفضل من لا شيء) مع التصريح بأنه لن يُقبل للاستعادة.
    let problem: string | null = null;

    try {
      const difference = findDifference(tables, parseBackup(content).tables, TABLES);
      if (difference) problem = difference;
      else if (orphans > 0) problem = `توجد ${orphans} علاقة مكسورة بين السجلات.`;
    } catch (error) {
      problem = message(error);
    }

    return {
      fileName: `internet-reseller-backup-${createdAt.replace(/[:.]/g, "-")}.json`,
      content,
      createdAt,
      summary: summarize(tables),
      warnings,
      problem,
    };
  }

  async restoreBackup(content: string): Promise<RestoreResult> {
    if (restoring) throw new Error("هناك عملية استعادة جارية بالفعل.");
    restoring = true;

    try {
      // الفحص الكامل قبل أي قراءة أو كتابة في القاعدة.
      const { tables } = parseBackup(content);
      return await runExclusive(() => performRestore(tables));
    } finally {
      restoring = false;
    }
  }
}

export const backupService = new BackupService();
