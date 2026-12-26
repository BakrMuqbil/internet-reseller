// صيغة ملف النسخة: الجداول والأعمدة وفحص الملف. لا يلمس قاعدة البيانات.
import { LATEST_SCHEMA_VERSION } from "@/lib/database/migrations";
import { INITIAL_SCHEMA } from "@/lib/database/migrations/v001-initial-schema";
import { V1_TABLES } from "@/lib/database/migrations/v001-schema-shape";
import { upgradeBackupTables } from "./backup.schema";
import { convertLegacyExport, isLegacyExport } from "./legacy-export";
import { sameSummary, summarize, type DataSummary } from "./backup.integrity";

export const BACKUP_FORMAT = "internet-reseller-manager";
export const BACKUP_VERSION = 1;
export const BACKUP_DATABASE_NAME = "internet_reseller_manager";

export const TABLES = {
  resellers: ["id", "name", "contact_person", "phone", "address", "notes", "status", "created_at", "updated_at"],
  card_categories: ["id", "name", "face_value", "wholesale_price", "retail_price", "description", "status", "created_at", "updated_at"],
  deliveries: ["id", "document_number", "reseller_id", "document_date", "status", "total_amount", "notes", "created_at", "updated_at", "posted_at", "reversed_at"],
  delivery_items: ["id", "delivery_id", "category_id", "quantity", "unit_price", "subtotal", "created_at"],
  payments: ["id", "document_number", "reseller_id", "amount", "payment_date", "payment_method", "notes", "status", "created_at", "updated_at", "posted_at", "reversed_at"],
  returns: ["id", "document_number", "reseller_id", "return_date", "status", "total_amount", "notes", "created_at", "updated_at", "posted_at", "reversed_at"],
  return_items: ["id", "return_id", "delivery_item_id", "quantity", "unit_price", "subtotal", "created_at"],
  account_transactions: ["id", "reseller_id", "transaction_date", "transaction_type", "reference_type", "reference_id", "description", "debit", "credit", "reversal_of", "created_at"],
  settings: ["key", "value", "updated_at"],
  audit_logs: ["id", "action", "entity_type", "entity_id", "details", "created_at"],
  schema_migrations: ["version", "applied_at"],
} as const;

export type TableName = keyof typeof TABLES;
export type BackupRow = Record<string, unknown>;
export type TableData = Record<TableName, BackupRow[]>;

export const TABLE_NAMES = Object.keys(TABLES) as TableName[];

export type BackupPayload = {
  format: string;
  version: number;
  exportedAt: string;
  // الحقول التالية غير موجودة في النسخ الأقدم، فغيابها مقبول.
  schemaVersion?: number;
  databaseName?: string;
  summary?: DataSummary;
  tables: TableData;
};

export type ParsedBackup = BackupPayload & {
  schemaVersion: number;
  /** صيغة exportToJson القديمة. */
  legacy: boolean;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

export function serializeBackup(tables: TableData, exportedAt: string): string {
  const payload: BackupPayload = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    schemaVersion: LATEST_SCHEMA_VERSION,
    databaseName: BACKUP_DATABASE_NAME,
    exportedAt,
    summary: summarize(tables),
    tables,
  };

  return JSON.stringify(payload, null, 2);
}

function assertRowColumns(tableName: TableName, row: BackupRow): void {
  const columns: readonly string[] = TABLES[tableName];
  const unknown = Object.keys(row).filter((key) => !columns.includes(key));

  if (unknown.length > 0) {
    throw new Error(
      `أعمدة غير معروفة في جدول ${tableName}: ${unknown.join("، ")}. لن تُستعاد النسخة حتى لا تضيع بيانات.`,
    );
  }

  const required =
    INITIAL_SCHEMA.tables.find((table) => table.name === tableName)
      ?.requiredColumns ?? [];
  const missing = required.filter((column) => !(column in row));

  if (missing.length > 0) {
    throw new Error(
      `أعمدة أساسية ناقصة في جدول ${tableName}: ${missing.join("، ")}.`,
    );
  }
}

// قيود CHECK وUNIQUE وFOREIGN KEY تفرضها القاعدة داخل معاملة الاستعادة.
function assertRowValues(tableName: TableName, row: BackupRow): void {
  for (const [name, column] of Object.entries(V1_TABLES[tableName].columns)) {
    const value = row[name] ?? null;
    const valid =
      value === null
        ? !column.notNull && !column.primaryKey
        : column.type === "INTEGER"
          ? Number.isSafeInteger(value)
          : typeof value === "string";

    if (!valid) {
      throw new Error(`قيمة غير صالحة في ${tableName}.${name}.`);
    }
  }
}

function resolveSchemaVersion(declared: unknown, migrationRows: BackupRow[]): number {
  const recorded = migrationRows
    .map((row) => Number(row.version))
    .sort((a, b) => a - b);

  // السجل هو دليل الإصدار في النسخ القديمة، ويجب أن يوافق schemaVersion.
  if (
    recorded.length === 0 ||
    recorded.some((version, i) => version !== i + 1) ||
    (declared !== undefined && declared !== recorded.length)
  ) {
    throw new Error("تعذر تحديد إصدار بنية النسخة، أو أن بياناته متعارضة.");
  }

  return recorded.length;
}

function assertEnvelope(payload: Record<string, unknown>): void {
  const { format, version, databaseName, tables } = payload;

  if (format !== BACKUP_FORMAT) {
    throw new Error("صيغة النسخة الاحتياطية غير مدعومة: ليست من هذا التطبيق.");
  }

  if (typeof version === "number" && version > BACKUP_VERSION) {
    throw new Error(
      `هذه النسخة أنشئت بإصدار أحدث من التطبيق (تنسيق ${version}). حدّث التطبيق ثم أعد المحاولة.`,
    );
  }

  if (version !== BACKUP_VERSION) {
    throw new Error("صيغة النسخة الاحتياطية غير مدعومة أو إصدارها غير صحيح.");
  }

  if (databaseName !== undefined && databaseName !== BACKUP_DATABASE_NAME) {
    throw new Error("هذه النسخة تخص قاعدة بيانات أخرى.");
  }

  if (!isObject(tables)) {
    throw new Error("بنية ملف النسخة الاحتياطية غير صحيحة.");
  }
}

/** يفحص الملف كاملاً ويرمي خطأً واضحاً عند أول خلل. */
export function parseBackup(content: string): ParsedBackup {
  if (!content.trim()) {
    throw new Error("ملف النسخة الاحتياطية فارغ.");
  }

  let payload: unknown;

  try {
    payload = JSON.parse(content);
  } catch {
    throw new Error("ملف النسخة الاحتياطية ليس JSON صالحاً، أو أنه غير مكتمل.");
  }

  if (!isObject(payload)) {
    throw new Error("بنية ملف النسخة الاحتياطية غير صحيحة.");
  }

  const legacy = !("format" in payload) && isLegacyExport(payload);
  if (!legacy) assertEnvelope(payload);

  const sourceTables = legacy
    ? convertLegacyExport(payload, TABLE_NAMES)
    : (payload.tables as Record<string, unknown>);

  const unknownTables = Object.keys(sourceTables).filter(
    (name) => !Object.hasOwn(TABLES, name),
  );

  if (unknownTables.length > 0) {
    throw new Error(`جداول غير معروفة في النسخة: ${unknownTables.join("، ")}`);
  }

  const tables = {} as TableData;

  for (const tableName of TABLE_NAMES) {
    const rows = sourceTables[tableName];

    if (!Array.isArray(rows)) {
      throw new Error(`بيانات جدول ${tableName} غير موجودة أو غير صالحة.`);
    }

    if (!rows.every(isObject)) {
      throw new Error(`يوجد سجل غير صالح في جدول ${tableName}.`);
    }

    tables[tableName] = rows;
  }

  const schemaVersion = resolveSchemaVersion(payload.schemaVersion, tables.schema_migrations);

  // الملخص يصف الملف كما كُتب، فيُفحص قبل أي ترقية.
  if (payload.summary !== undefined && !sameSummary(payload.summary, summarize(tables))) {
    throw new Error(
      "محتوى النسخة لا يطابق ملخصها (أعداد السجلات أو الأرصدة). الملف تالف أو معدَّل.",
    );
  }

  const upgraded = upgradeBackupTables(tables, schemaVersion) as TableData;

  for (const tableName of TABLE_NAMES) {
    for (const row of upgraded[tableName]) {
      assertRowColumns(tableName, row);
      assertRowValues(tableName, row);
    }
  }

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    schemaVersion,
    databaseName: BACKUP_DATABASE_NAME,
    exportedAt: typeof payload.exportedAt === "string" ? payload.exportedAt : "",
    tables: upgraded,
    legacy,
  };
}
