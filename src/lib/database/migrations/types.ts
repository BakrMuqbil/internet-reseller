import type { SQLiteDBConnection } from "@capacitor-community/sqlite";

/** الجزء الذي يحتاجه نظام الـ migrations من اتصال SQLite. */
export type MigrationDb = Pick<
  SQLiteDBConnection,
  | "query"
  | "execute"
  | "run"
  | "beginTransaction"
  | "commitTransaction"
  | "rollbackTransaction"
  | "isTransactionActive"
>;

export interface Migration {
  version: number;
  name: string;
  /** جملة SQL واحدة في كل عنصر. */
  statements: readonly string[];
}

export interface TableDefinition {
  name: string;
  sql: string;
  /** أعمدة يجب وجودها في ملفات النسخ؛ غيابها من القاعدة يوقف التحديث. */
  requiredColumns: readonly string[];
  /** أعمدة تقبل NULL ويمكن إضافتها بأمان: الاسم ← النوع. */
  optionalColumns: Readonly<Record<string, string>>;
}

export interface SchemaDefinition {
  tables: readonly TableDefinition[];
  indexes: readonly { name: string; sql: string }[];
}

export interface ColumnShape {
  type: string;
  notNull: boolean;
  defaultValue: string | null;
  primaryKey: number;
}

export interface TableShape {
  columns: Record<string, ColumnShape>;
  foreignKeys: string[];
  uniques: string[];
  checks: string[];
  autoIncrement: boolean;
}

export interface IndexShape {
  table: string;
  unique: boolean;
  columns: string;
  where: string;
}
