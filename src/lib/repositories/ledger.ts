import type { SQLiteDBConnection } from "@capacitor-community/sqlite";



// كل دوال هذا الملف تُستدعى من داخل runTransaction فقط.

export type DocumentKind = "delivery" | "payment" | "return";

const DOCUMENTS = {
  delivery: { table: "deliveries", dateColumn: "document_date", prefix: "DL", label: "سند تسليم" },
  payment: { table: "payments", dateColumn: "payment_date", prefix: "PY", label: "سند تحصيل" },
  return: { table: "returns", dateColumn: "return_date", prefix: "RT", label: "سند مرتجع" },
} as const;

/** رقم بصيغة XX-YYYYMMDDHHMMSS، مع لاحقة -2 وما بعدها عند التعارض. */
export async function nextDocumentNumber(
  db: SQLiteDBConnection,
  kind: DocumentKind,
  now: string,
): Promise<string> {
  const { table, prefix } = DOCUMENTS[kind];
  const base = `${prefix}-${now.replace(/[-:.TZ]/g, "").slice(0, 14)}`;

  for (let attempt = 1; ; attempt++) {
    const candidate = attempt === 1 ? base : `${base}-${attempt}`;
    const result = await db.query(
      `SELECT 1 FROM ${table} WHERE document_number = ? LIMIT 1;`,
      [candidate],
    );

    if (!result.values?.length) return candidate;
  }
}

/** لا سندات جديدة إلا لنقطة بيع موجودة ونشطة. */
export async function assertActiveReseller(
  db: SQLiteDBConnection,
  resellerId: number,
  operation: string,
): Promise<void> {
  const result = await db.query(
    "SELECT status FROM resellers WHERE id = ? LIMIT 1;",
    [resellerId],
  );
  const reseller = result.values?.[0];

  if (!reseller) throw new Error("نقطة البيع غير موجود.");
  if (reseller.status !== "active") {
    throw new Error(`لا يمكن تسجيل ${operation} لنقطة بيع موقوف.`);
  }
}

export async function insertLedgerEntry(
  db: SQLiteDBConnection,
  entry: {
    reseller_id: number;
    transaction_date: string;
    transaction_type: string;
    reference_type: string;
    reference_id: number;
    description: string;
    debit: number;
    credit: number;
    reversal_of?: number | null;
    created_at: string;
  },
): Promise<void> {
  await db.run(
    `INSERT INTO account_transactions (
      reseller_id,
      transaction_date,
      transaction_type,
      reference_type,
      reference_id,
      description,
      debit,
      credit,
      reversal_of,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      entry.reseller_id,
      entry.transaction_date,
      entry.transaction_type,
      entry.reference_type,
      entry.reference_id,
      entry.description,
      entry.debit,
      entry.credit,
      entry.reversal_of ?? null,
      entry.created_at,
    ],
    false,
  );
}

export async function insertAuditLog(
  db: SQLiteDBConnection,
  action: string,
  entityType: string,
  entityId: number | null,
  details: Record<string, unknown>,
  createdAt: string,
): Promise<void> {
  await db.run(
    `INSERT INTO audit_logs (
      action,
      entity_type,
      entity_id,
      details,
      created_at
    ) VALUES (?, ?, ?, ?, ?);`,
    [action, entityType, entityId, JSON.stringify(details), createdAt],
    false,
  );
}

/**
 * وظيفة العكس أزيلت. تبقى أعمدة legacy في قاعدة البيانات لقراءة النسخ
 * القديمة، بينما العمليات الجديدة تستخدم الحذف المباشر.
 */
