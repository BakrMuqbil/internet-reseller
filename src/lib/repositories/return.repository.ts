import type { SQLiteDBConnection } from "@capacitor-community/sqlite";

import { afterCommit, runRead, runTransaction } from "@/lib/database/transaction";

import {
  assertActiveReseller,
  insertAuditLog,
  insertLedgerEntry,
  nextDocumentNumber,
} from "./ledger";
import type { ReturnInput, ReturnItem, SalesReturn } from "./return.types";

export class ReturnRepository {
  getById(id: number): Promise<SalesReturn | null> {
    return runRead((db) => this.read(db, id));
  }

  private async read(
    db: SQLiteDBConnection,
    id: number,
  ): Promise<SalesReturn | null> {
    const result = await db.query(
      "SELECT * FROM returns WHERE id = ? LIMIT 1;",
      [id],
    );
    const salesReturn = result.values?.[0] as SalesReturn | undefined;

    if (!salesReturn) return null;

    const items = await db.query(
      "SELECT * FROM return_items WHERE return_id = ? ORDER BY id ASC;",
      [id],
    );
    salesReturn.items = (items.values ?? []) as ReturnItem[];

    return salesReturn;
  }

  /** القيمة = الكمية المرتجعة × سعر الوحدة الأصلي في بند التسليم. */
  async createAndPost(input: ReturnInput): Promise<SalesReturn> {
    const returnId = await runTransaction(async (db) => {
      const now = new Date().toISOString();

      await assertActiveReseller(db, input.reseller_id, "مرتجع");

      let totalAmount = 0;
      const prepared = [];

      for (const item of input.items) {
        const sourceResult = await db.query(
          `SELECT di.quantity, di.unit_price, d.reseller_id, d.status, d.document_date,
             (SELECT COALESCE(SUM(ri.quantity), 0)
              FROM return_items ri
              INNER JOIN returns rt ON rt.id = ri.return_id
              WHERE ri.delivery_item_id = di.id AND rt.status = 'posted') AS returned
           FROM delivery_items di
           INNER JOIN deliveries d ON d.id = di.delivery_id
           WHERE di.id = ?
           LIMIT 1;`,
          [item.delivery_item_id],
        );
        const source = sourceResult.values?.[0];

        if (!source) throw new Error("بند التسليم الأصلي غير موجود.");
        if (Number(source.reseller_id) !== input.reseller_id) {
          throw new Error("بند التسليم لا يخص نقطة البيع المحددة.");
        }
        if (source.status !== "posted") {
          throw new Error("لا يمكن الإرجاع من سند تسليم غير معتمد أو معكوس.");
        }
        if (input.return_date < String(source.document_date)) {
          throw new Error("تاريخ المرتجع لا يمكن أن يسبق تاريخ التسليم.");
        }

        const available = Number(source.quantity) - Number(source.returned);

        if (item.quantity > available) {
          throw new Error(
            `الكمية المرتجعة (${item.quantity}) أكبر من المتاح للإرجاع (${available}).`,
          );
        }

        const unitPrice = Number(source.unit_price);
        const subtotal = item.quantity * unitPrice;
        totalAmount += subtotal;

        if (!Number.isSafeInteger(totalAmount)) {
          throw new Error("إجمالي المرتجع أكبر من الحد المسموح.");
        }

        prepared.push({ ...item, unit_price: unitPrice, subtotal });
      }

      if (totalAmount <= 0) throw new Error("قيمة المرتجع غير صحيحة.");

      const documentNumber = await nextDocumentNumber(db, "return", now);

      await db.run(
        `INSERT INTO returns (
          document_number, reseller_id, return_date, status,
          total_amount, notes, created_at, updated_at, posted_at
        ) VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, ?);`,
        [
          documentNumber,
          input.reseller_id,
          input.return_date,
          totalAmount,
          input.notes ?? null,
          now,
          now,
          now,
        ],
        false,
      );

      const idResult = await db.query(
        "SELECT id FROM returns WHERE document_number = ? LIMIT 1;",
        [documentNumber],
      );
      const returnId = Number(idResult.values?.[0]?.id);

      if (!Number.isInteger(returnId) || returnId <= 0) {
        throw new Error("تعذر تحديد رقم سند المرتجع.");
      }

      for (const item of prepared) {
        await db.run(
          `INSERT INTO return_items (
            return_id, delivery_item_id, quantity, unit_price, subtotal, created_at
          ) VALUES (?, ?, ?, ?, ?, ?);`,
          [
            returnId,
            item.delivery_item_id,
            item.quantity,
            item.unit_price,
            item.subtotal,
            now,
          ],
          false,
        );
      }

      await insertLedgerEntry(db, {
        reseller_id: input.reseller_id,
        transaction_date: input.return_date,
        transaction_type: "return",
        reference_type: "return",
        reference_id: returnId,
        description: `سند مرتجع رقم ${documentNumber}`,
        debit: 0,
        credit: totalAmount,
        created_at: now,
      });

      await insertAuditLog(
        db,
        "create_and_post",
        "return",
        returnId,
        {
          document_number: documentNumber,
          reseller_id: input.reseller_id,
          total_amount: totalAmount,
          items_count: prepared.length,
        },
        now,
      );

      return returnId;
    });

    return afterCommit(() => this.getById(returnId));
  }


  async delete(id: number): Promise<void> {
    await runTransaction(async (db) => {
      const found = await db.query("SELECT id, reseller_id, document_number FROM returns WHERE id = ? LIMIT 1;", [id]);
      const doc = found.values?.[0];
      if (!doc) throw new Error("سند المرتجع غير موجود.");
      await db.run("DELETE FROM account_transactions WHERE reference_type = 'return' AND reference_id = ?;", [id], false);
      await db.run("DELETE FROM return_items WHERE return_id = ?;", [id], false);
      await db.run("DELETE FROM returns WHERE id = ?;", [id], false);
      await insertAuditLog(db, "delete", "return", id, {
        document_number: String(doc.document_number), reseller_id: Number(doc.reseller_id),
      }, new Date().toISOString());
    });
  }

}

export const returnRepository = new ReturnRepository();
