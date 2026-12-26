import { runAtomically } from "../safety";
import { MIGRATIONS } from "./index";
import { readIndexShape, readTableShape } from "./schema-shape";
import type { Migration, MigrationDb } from "./types";
import { INITIAL_SCHEMA } from "./v001-initial-schema";
import { V1_INDEXES, V1_TABLES } from "./v001-schema-shape";

const BASELINE_VERSION = 1;

export class MigrationError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "MigrationError";
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function queryRows(
  db: MigrationDb,
  sql: string,
): Promise<Record<string, unknown>[]> {
  const result = await db.query(sql);
  return (result.values ?? []) as Record<string, unknown>[];
}

async function listObjects(
  db: MigrationDb,
  type: "table" | "index",
): Promise<Set<string>> {
  const rows = await queryRows(
    db,
    `SELECT name FROM sqlite_master WHERE type = '${type}';`,
  );
  return new Set(rows.map((row) => String(row.name)));
}

async function listColumns(
  db: MigrationDb,
  table: string,
): Promise<Set<string>> {
  const rows = await queryRows(db, `PRAGMA table_info("${table}");`);
  return new Set(rows.map((row) => String(row.name)));
}

async function readAppliedVersions(
  db: MigrationDb,
  tables: Set<string>,
): Promise<number[]> {
  if (!tables.has("schema_migrations")) return [];

  const columns = await listColumns(db, "schema_migrations");

  if (!columns.has("version") || !columns.has("applied_at")) {
    throw new MigrationError(
      "جدول schema_migrations بشكل غير معروف. أوقف التحديث حفاظاً على البيانات.",
    );
  }

  const rows = await queryRows(
    db,
    "SELECT version FROM schema_migrations ORDER BY version;",
  );
  return rows.map((row) => Number(row.version));
}

async function foreignKeyViolations(db: MigrationDb): Promise<number> {
  return (await queryRows(db, "PRAGMA foreign_key_check;")).length;
}

/** ينفذ العمل داخل معاملة واحدة: إما ينجح كله أو لا يتغير شيء. */
async function inTransaction(
  db: MigrationDb,
  work: () => Promise<void>,
): Promise<void> {
  await runAtomically(db, work);
}

async function recordVersion(db: MigrationDb, version: number): Promise<void> {
  await db.run(
    "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?);",
    [version, new Date().toISOString()],
    false,
  );
}

async function applyStatements(
  db: MigrationDb,
  statements: readonly string[],
): Promise<void> {
  for (const statement of statements) {
    await db.execute(statement, false);
  }
}

/** يقارن القاعدة الفعلية بمخطط الإصدار 1 ويعيد قائمة الاختلافات. */
async function findSchemaDifferences(db: MigrationDb): Promise<string[]> {
  const problems: string[] = [];
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

  for (const table of INITIAL_SCHEMA.tables) {
    const expected = V1_TABLES[table.name];
    const actual = await readTableShape(db, table.name);

    for (const [name, column] of Object.entries(expected.columns)) {
      const found = actual.columns[name];

      if (!found) {
        if (!(name in table.optionalColumns)) {
          problems.push(`${table.name}.${name}: عمود مفقود`);
        }
      } else if (!same(found, column)) {
        problems.push(`${table.name}.${name}: تعريف العمود مختلف`);
      }
    }

    // عمود إضافي مقبول فقط إذا كان لا يمنع الإدراج.
    for (const [name, column] of Object.entries(actual.columns)) {
      if (name in expected.columns) continue;
      if (column.primaryKey || (column.notNull && column.defaultValue === null)) {
        problems.push(`${table.name}.${name}: عمود إضافي إلزامي`);
      }
    }

    for (const key of ["foreignKeys", "uniques", "checks", "autoIncrement"] as const) {
      if (!same(actual[key], expected[key])) {
        problems.push(`${table.name}: اختلاف في ${key}`);
      }
    }
  }

  for (const [name, expected] of Object.entries(V1_INDEXES)) {
    const actual = await readIndexShape(db, name);
    if (actual && !same(actual, expected)) {
      problems.push(`${name}: تعريف الفهرس مختلف`);
    }
  }

  const triggers = await queryRows(
    db,
    "SELECT name, tbl_name FROM sqlite_master WHERE type = 'trigger';",
  );

  for (const trigger of triggers) {
    if (String(trigger.tbl_name) in V1_TABLES) {
      problems.push(`${String(trigger.name)}: trigger غير متوقع`);
    }
  }

  return problems;
}

function unsafeSchema(problems: string[]): MigrationError {
  return new MigrationError(
    `قاعدة البيانات لا تطابق المخطط المتوقع ولا يمكن تحديثها بأمان (${problems.join("، ")}). لم يُعدَّل أي شيء؛ لا تحذف التطبيق أو بياناته.`,
  );
}

/**
 * يعالج قاعدة قائمة عند مستوى الإصدار 1 (بسجل أو بدونه). لا يُنشأ أي جدول
 * بيانات مفقود، لأن إنشاءه فارغاً يخفي فقداناً حدث. المسموح فقط: جدول
 * schema_migrations (بيانات وصفية)، وأعمدة NULL الاختيارية، والفهارس.
 */
async function reconcileBaseline(
  db: MigrationDb,
  tables: Set<string>,
  isRecorded: boolean,
): Promise<void> {
  const missingTables = INITIAL_SCHEMA.tables
    .map((table) => table.name)
    .filter((name) => name !== "schema_migrations" && !tables.has(name));

  if (missingTables.length > 0) {
    throw unsafeSchema(missingTables.map((name) => `${name}: جدول مفقود`));
  }

  const repairs: string[] = [];

  if (!tables.has("schema_migrations")) {
    repairs.push(
      ...INITIAL_SCHEMA.tables
        .filter((table) => table.name === "schema_migrations")
        .map((table) => table.sql),
    );
  }

  // يُفحص كل شيء قبل أي كتابة. غياب schema_migrations يُعالج أعلاه.
  const problems = (await findSchemaDifferences(db)).filter(
    (problem) =>
      tables.has("schema_migrations") || !problem.startsWith("schema_migrations"),
  );

  if (problems.length > 0) throw unsafeSchema(problems);

  for (const table of INITIAL_SCHEMA.tables) {
    if (!tables.has(table.name)) continue;
    const columns = await listColumns(db, table.name);

    for (const [column, type] of Object.entries(table.optionalColumns)) {
      if (!columns.has(column)) {
        console.warn(`Adding missing nullable column ${table.name}.${column}`);
        repairs.push(`ALTER TABLE "${table.name}" ADD COLUMN "${column}" ${type};`);
      }
    }
  }

  const indexes = await listObjects(db, "index");

  for (const index of INITIAL_SCHEMA.indexes) {
    if (!indexes.has(index.name)) repairs.push(index.sql);
  }

  if (repairs.length === 0 && isRecorded) return;

  await inTransaction(db, async () => {
    await applyStatements(db, repairs);

    const remaining = await findSchemaDifferences(db);
    if (remaining.length > 0) throw unsafeSchema(remaining);

    if (!isRecorded) await recordVersion(db, BASELINE_VERSION);
  });
}

async function applyMigration(
  db: MigrationDb,
  migration: Migration,
): Promise<void> {
  await inTransaction(db, async () => {
    // القاعدة الجديدة لا تحتوي جداول بعد، فلا مخالفات سابقة.
    const before = await foreignKeyViolations(db);
    await applyStatements(db, migration.statements);

    if ((await foreignKeyViolations(db)) > before) {
      throw new MigrationError("أحدث التحديث سجلات يتيمة.");
    }

    await recordVersion(db, migration.version);
  });
}

async function migrate(
  db: MigrationDb,
  migrations: readonly Migration[],
): Promise<void> {
  if (migrations.some((migration, i) => migration.version !== i + 1)) {
    throw new MigrationError("أرقام الـ migrations يجب أن تكون متتالية من 1.");
  }

  // الإضافة تفعّلها عند فتح الاتصال؛ هذا تأكيد خارج أي معاملة.
  await db.execute("PRAGMA foreign_keys = ON;", false);

  const tables = await listObjects(db, "table");
  const applied = await readAppliedVersions(db, tables);
  let current = applied.at(-1) ?? 0;

  if (current > migrations.length) {
    throw new MigrationError(
      `قاعدة البيانات بإصدار أحدث (${current}) من التطبيق (${migrations.length}). حدّث التطبيق.`,
    );
  }

  if (applied.some((version, i) => version !== i + 1)) {
    throw new MigrationError(
      `سجل schema_migrations غير متسلسل (${applied.join(", ")}). أوقف التحديث حفاظاً على البيانات.`,
    );
  }

  // لا يكفي غياب السجل لاعتبار القاعدة جديدة: نفحص الجداول الفعلية.
  const hasAppTables = INITIAL_SCHEMA.tables.some(
    (table) => table.name !== "schema_migrations" && tables.has(table.name),
  );

  if (current === BASELINE_VERSION || (current === 0 && hasAppTables)) {
    await reconcileBaseline(db, tables, current === BASELINE_VERSION);
    current = BASELINE_VERSION;
  }

  for (const migration of migrations.slice(current)) {
    try {
      await applyMigration(db, migration);
    } catch (error) {
      throw new MigrationError(
        `فشل تحديث قاعدة البيانات ${migration.version} (${migration.name}): ${errorMessage(error)}`,
        { cause: error },
      );
    }
  }

  // سجلات يتيمة قديمة لا تمنع التشغيل، لكنها تُسجَّل للمراجعة.
  const orphans = await foreignKeyViolations(db);

  if (orphans > 0) {
    console.warn(`Database has ${orphans} foreign key violation(s).`);
  }
}

export async function runMigrations(
  db: MigrationDb,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<void> {
  try {
    await migrate(db, migrations);
  } catch (error) {
    if (error instanceof MigrationError) throw error;

    throw new MigrationError(
      `تعذرت تهيئة قاعدة البيانات: ${errorMessage(error)}`,
      { cause: error },
    );
  }
}
