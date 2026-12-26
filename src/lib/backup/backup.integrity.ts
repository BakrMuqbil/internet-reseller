// حسابات التحقق: الملخص، والمقارنة صفاً بصف، وملاحظات العلاقات المالية.
import { balanceEffect } from "@/lib/repositories/balance.sql";
import type { BackupRow, TableData, TableName } from "./backup.format";

export interface DataSummary {
  /** عدد السجلات لكل جدول بيانات (دون schema_migrations). */
  rowCounts: Record<string, number>;
  totalDebit: number;
  totalCredit: number;
  /** رقم نقطة البيع ← الرصيد (مدين - دائن). */
  balances: Record<string, number>;
}

export function summarize(tables: TableData): DataSummary {
  const rowCounts: Record<string, number> = {};

  for (const [name, rows] of Object.entries(tables)) {
    if (name !== "schema_migrations") rowCounts[name] = rows.length;
  }

  const balances: Record<string, number> = {};
  for (const reseller of tables.resellers) balances[String(reseller.id)] = 0;

  let totalDebit = 0;
  let totalCredit = 0;

  for (const entry of tables.account_transactions) {
    const debit = Number(entry.debit);
    const credit = Number(entry.credit);
    const id = String(entry.reseller_id);

    totalDebit += debit;
    totalCredit += credit;
    balances[id] = (balances[id] ?? 0) + balanceEffect(debit, credit);
  }

  return { rowCounts, totalDebit, totalCredit, balances };
}

const stable = (value: unknown): string =>
  JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1)))
      : item,
  );

export function sameSummary(declared: unknown, actual: DataSummary): boolean {
  const { rowCounts, totalDebit, totalCredit, balances } = (declared ?? {}) as DataSummary;
  return stable({ rowCounts, totalDebit, totalCredit, balances }) === stable(actual);
}

const rowKey = (table: string, row: BackupRow) =>
  String(table === "settings" ? row.key : table === "schema_migrations" ? row.version : row.id);

/** أول اختلاف بين المتوقع والفعلي، أو null عند التطابق التام. */
export function findDifference(
  expected: TableData,
  actual: TableData,
  columns: Readonly<Record<TableName, readonly string[]>>,
  skip: readonly TableName[] = [],
): string | null {
  for (const table of Object.keys(columns) as TableName[]) {
    if (skip.includes(table)) continue;

    if (expected[table].length !== actual[table].length) {
      return `عدد سجلات ${table}: المتوقع ${expected[table].length} والفعلي ${actual[table].length}`;
    }

    const found = new Map(actual[table].map((row) => [rowKey(table, row), row]));

    for (const row of expected[table]) {
      const other = found.get(rowKey(table, row));
      if (!other) return `سجل مفقود في ${table} (${rowKey(table, row)})`;

      for (const column of columns[table]) {
        if ((row[column] ?? null) !== (other[column] ?? null)) {
          return `قيمة مختلفة في ${table}.${column} (${rowKey(table, row)})`;
        }
      }
    }
  }

  return null;
}

/**
 * ملاحظات على سلامة السندات المعكوسة وروابطها. لا تمنع الاستعادة: البيانات
 * تُنقل كما هي، ورفض نسخة قديمة بسببها قد يترك المستخدم دون بياناته.
 */
export function findWarnings(tables: TableData): string[] {
  const warnings: string[] = [];
  const entries = new Map(tables.account_transactions.map((t) => [t.id, t]));
  const reversedOriginals = new Set<unknown>();
  const reversedDocuments = new Set<string>();

  for (const entry of tables.account_transactions) {
    if (entry.reversal_of == null) continue;

    const original = entries.get(entry.reversal_of);
    const label = `القيد العكسي رقم ${entry.id}`;

    if (
      !original ||
      original.reversal_of != null ||
      original.reseller_id !== entry.reseller_id ||
      original.reference_type !== entry.reference_type ||
      original.reference_id !== entry.reference_id
    ) {
      warnings.push(`${label} لا يشير إلى حركة أصلية مطابقة.`);
    } else if (original.debit !== entry.credit || original.credit !== entry.debit) {
      warnings.push(`${label} لا يعادل مبلغ الحركة الأصلية.`);
    }

    if (reversedOriginals.has(entry.reversal_of)) {
      warnings.push(`الحركة رقم ${entry.reversal_of} معكوسة أكثر من مرة.`);
    }

    reversedOriginals.add(entry.reversal_of);
    reversedDocuments.add(`${entry.reference_type}:${entry.reference_id}`);
  }

  const documents = [
    ["delivery", tables.deliveries],
    ["payment", tables.payments],
    ["return", tables.returns],
  ] as const;

  for (const [kind, rows] of documents) {
    for (const row of rows) {
      if ((row.status === "reversed") !== reversedDocuments.has(`${kind}:${row.id}`)) {
        warnings.push(`حالة السند ${row.document_number} لا توافق قيوده المالية.`);
      }
    }
  }

  return warnings;
}
