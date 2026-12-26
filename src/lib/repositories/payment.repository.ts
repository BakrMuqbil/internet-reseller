
import { afterCommit, runRead, runTransaction } from "@/lib/database/transaction";

import {
  assertActiveReseller,
  insertAuditLog,
  insertLedgerEntry,
  nextDocumentNumber,
} from "./ledger";

import { containsPattern } from "./like";
import type {
  Payment,
  PaymentInput,
  PaymentListOptions,
} from "./payment.types";

export class PaymentRepository {
  async list(options: PaymentListOptions = {}): Promise<Payment[]> {
    const search = options.search?.trim();
    const where = search ? "WHERE p.document_number LIKE ? ESCAPE '\\' OR r.name LIKE ? ESCAPE '\\' OR p.payment_date LIKE ? ESCAPE '\\'" : "";
    const values: (string | number)[] = [];
    if (search) {
      const pattern = containsPattern(search);
      values.push(pattern, pattern, pattern);
    }
    const limit = Math.min(500, Math.max(1, Math.floor(options.limit ?? 500)));
    const offset = Math.max(0, Math.floor(options.offset ?? 0));
    values.push(limit, offset);

    const result = await runRead((db) => db.query(
      `SELECT p.*, r.name AS reseller_name
       FROM payments p
       INNER JOIN resellers r ON r.id = p.reseller_id
       ${where}
       ORDER BY p.id DESC
       LIMIT ? OFFSET ?;`,
      values,
    ));

    return (result.values ?? []) as Payment[];
  }

  async getCount(): Promise<number> {
    const result = await runRead((db) => db.query("SELECT COUNT(*) AS count FROM payments;"));
    return Number(result.values?.[0]?.count ?? 0);
  }

  async getById(id: number): Promise<Payment | null> {
    const result = await runRead((db) => db.query(
      `SELECT
         p.*,
         r.name AS reseller_name
       FROM payments p
       INNER JOIN resellers r ON r.id = p.reseller_id
       WHERE p.id = ?
       LIMIT 1;`,
      [id],
    ));

    return (result.values?.[0] as Payment | undefined) ?? null;
  }

  /** عدد وإجمالي كل السندات المعتمدة، دون حد قائمة العرض. */
  async getPostedSummary(): Promise<{ count: number; total_amount: number }> {
    const result = await runRead((db) => db.query(
      `SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total_amount
       FROM payments
       WHERE status = 'posted';`,
    ));

    return {
      count: Number(result.values?.[0]?.count ?? 0),
      total_amount: Number(result.values?.[0]?.total_amount ?? 0),
    };
  }

  async createAndPost(input: PaymentInput): Promise<Payment> {
    const paymentId = await runTransaction(async (db) => {
      const now = new Date().toISOString();
      const documentNumber = await nextDocumentNumber(db, "payment", now);

      await assertActiveReseller(db, input.reseller_id, "تحصيل");

      await db.run(
        `INSERT INTO payments (
          document_number,
          reseller_id,
          amount,
          payment_date,
          payment_method,
          notes,
          status,
          created_at,
          updated_at,
          posted_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'posted', ?, ?, ?);`,
        [
          documentNumber,
          input.reseller_id,
          input.amount,
          input.payment_date,
          input.payment_method ?? null,
          input.notes ?? null,
          now,
          now,
          now,
        ],
        false,
      );

      const paymentResult = await db.query(
        `SELECT id
         FROM payments
         WHERE document_number = ?
         LIMIT 1;`,
        [documentNumber],
      );

      const paymentId = Number(
        paymentResult.values?.[0]?.id,
      );

      if (!Number.isInteger(paymentId) || paymentId <= 0) {
        throw new Error("تعذر تحديد رقم سند التحصيل.");
      }

      await insertLedgerEntry(db, {
        reseller_id: input.reseller_id,
        transaction_date: input.payment_date,
        transaction_type: "payment",
        reference_type: "payment",
        reference_id: paymentId,
        description: `سند تحصيل رقم ${documentNumber}`,
        debit: 0,
        credit: input.amount,
        created_at: now,
      });

      await insertAuditLog(
        db,
        "create_and_post",
        "payment",
        paymentId,
        {
          document_number: documentNumber,
          reseller_id: input.reseller_id,
          amount: input.amount,
          payment_method: input.payment_method ?? null,
        },
        now,
      );

      return paymentId;
    });

    return afterCommit(() => this.getById(paymentId));
  }


  async delete(id: number): Promise<void> {
    await runTransaction(async (db) => {
      const found = await db.query("SELECT id, reseller_id, document_number FROM payments WHERE id = ? LIMIT 1;", [id]);
      const doc = found.values?.[0];
      if (!doc) throw new Error("سند التحصيل غير موجود.");
      await db.run("DELETE FROM account_transactions WHERE reference_type = 'payment' AND reference_id = ?;", [id], false);
      await db.run("DELETE FROM payments WHERE id = ?;", [id], false);
      await insertAuditLog(db, "delete", "payment", id, {
        document_number: String(doc.document_number), reseller_id: Number(doc.reseller_id),
      }, new Date().toISOString());
    });
  }

}

export const paymentRepository = new PaymentRepository();
