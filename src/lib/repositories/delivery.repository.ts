import type { SQLiteDBConnection } from "@capacitor-community/sqlite";


import { afterCommit, runRead, runTransaction } from "@/lib/database/transaction";

import {
  assertActiveReseller,
  insertAuditLog,
  insertLedgerEntry,
  nextDocumentNumber,
} from "./ledger";

import { containsPattern } from "./like";
import type {
  Delivery,
  DeliveryInput,
  DeliveryListOptions,
} from "./delivery.types";

export class DeliveryRepository {
  async list(options: DeliveryListOptions = {}): Promise<Delivery[]> {
    const search = options.search?.trim();
    const where = search ? "WHERE d.document_number LIKE ? ESCAPE '\\' OR r.name LIKE ? ESCAPE '\\'" : "";
    const values: (string | number)[] = [];
    if (search) {
      const pattern = containsPattern(search);
      values.push(pattern, pattern);
    }
    const limit = Math.min(500, Math.max(1, Math.floor(options.limit ?? 500)));
    const offset = Math.max(0, Math.floor(options.offset ?? 0));
    values.push(limit, offset);

    const result = await runRead((db) => db.query(
      `SELECT d.*, r.name AS reseller_name
       FROM deliveries d
       INNER JOIN resellers r ON r.id = d.reseller_id
       ${where}
       ORDER BY d.id DESC
       LIMIT ? OFFSET ?;`,
      values,
    ));

    return (result.values ?? []) as Delivery[];
  }

  async getCount(): Promise<number> {
    const result = await runRead((db) => db.query("SELECT COUNT(*) AS count FROM deliveries;"));
    return Number(result.values?.[0]?.count ?? 0);
  }

  getById(id: number): Promise<Delivery | null> {
    return runRead((db) => this.read(db, id));
  }

  private async read(
    db: SQLiteDBConnection,
    id: number,
  ): Promise<Delivery | null> {
    const result = await db.query(
      `SELECT
         d.*,
         r.name AS reseller_name
       FROM deliveries d
       INNER JOIN resellers r ON r.id = d.reseller_id
       WHERE d.id = ?
       LIMIT 1;`,
      [id],
    );

    const delivery = result.values?.[0] as Delivery | undefined;

    if (!delivery) return null;

    const itemsResult = await db.query(
      `SELECT
         di.*,
         c.name AS category_name
       FROM delivery_items di
       INNER JOIN card_categories c ON c.id = di.category_id
       WHERE di.delivery_id = ?
       ORDER BY di.id ASC;`,
      [id],
    );

    delivery.items = (itemsResult.values ?? []) as Delivery["items"];

    return delivery;
  }

  /** عدد وإجمالي كل السندات المعتمدة، دون حد قائمة العرض. */
  async getPostedSummary(): Promise<{ count: number; total_amount: number }> {
    const result = await runRead((db) => db.query(
      `SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS total_amount
       FROM deliveries
       WHERE status = 'posted';`,
    ));

    return {
      count: Number(result.values?.[0]?.count ?? 0),
      total_amount: Number(result.values?.[0]?.total_amount ?? 0),
    };
  }

  async createAndPost(input: DeliveryInput): Promise<Delivery> {
    const deliveryId = await runTransaction(async (db) => {
      const now = new Date().toISOString();
      const documentNumber = await nextDocumentNumber(db, "delivery", now);

      await assertActiveReseller(db, input.reseller_id, "تسليم");

      let totalAmount = 0;

      const preparedItems: Array<{
        category_id: number;
        quantity: number;
        unit_price: number;
        subtotal: number;
      }> = [];

      for (const item of input.items) {
        const categoryResult = await db.query(
          `SELECT id, name, wholesale_price, status
           FROM card_categories
           WHERE id = ?
           LIMIT 1;`,
          [item.category_id],
        );

        const category = categoryResult.values?.[0];

        if (!category) {
          throw new Error("إحدى فئات الكروت غير موجودة.");
        }

        if (category.status !== "active") {
          throw new Error(
            `فئة "${category.name}" متوقفة ولا يمكن تسليمها.`,
          );
        }

        const unitPrice = Number(category.wholesale_price);
        const subtotal = item.quantity * unitPrice;

        if (
          !Number.isSafeInteger(subtotal) ||
          subtotal <= 0
        ) {
          throw new Error("قيمة أحد بنود التسليم غير صحيحة.");
        }

        totalAmount += subtotal;

        if (!Number.isSafeInteger(totalAmount)) {
          throw new Error("إجمالي التسليم أكبر من الحد المسموح.");
        }

        preparedItems.push({
          category_id: item.category_id,
          quantity: item.quantity,
          unit_price: unitPrice,
          subtotal,
        });
      }

      await db.run(
        `INSERT INTO deliveries (
          document_number,
          reseller_id,
          document_date,
          status,
          total_amount,
          notes,
          created_at,
          updated_at,
          posted_at
        ) VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, ?);`,
        [
          documentNumber,
          input.reseller_id,
          input.document_date,
          totalAmount,
          input.notes ?? null,
          now,
          now,
          now,
        ],
        false,
      );

      const deliveryResult = await db.query(
        `SELECT id
         FROM deliveries
         WHERE document_number = ?
         LIMIT 1;`,
        [documentNumber],
      );

      const deliveryId = Number(deliveryResult.values?.[0]?.id);

      if (!Number.isInteger(deliveryId) || deliveryId <= 0) {
        throw new Error("تعذر تحديد رقم سند التسليم.");
      }

      for (const item of preparedItems) {
        await db.run(
          `INSERT INTO delivery_items (
            delivery_id,
            category_id,
            quantity,
            unit_price,
            subtotal,
            created_at
          ) VALUES (?, ?, ?, ?, ?, ?);`,
          [
            deliveryId,
            item.category_id,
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
        transaction_date: input.document_date,
        transaction_type: "delivery",
        reference_type: "delivery",
        reference_id: deliveryId,
        description: `سند تسليم رقم ${documentNumber}`,
        debit: totalAmount,
        credit: 0,
        created_at: now,
      });

      await insertAuditLog(
        db,
        "create_and_post",
        "delivery",
        deliveryId,
        {
          document_number: documentNumber,
          reseller_id: input.reseller_id,
          total_amount: totalAmount,
          items_count: preparedItems.length,
        },
        now,
      );

      return deliveryId;
    });

    return afterCommit(() => this.getById(deliveryId));
  }


  async delete(id: number): Promise<void> {
    await runTransaction(async (db) => {
      const found = await db.query("SELECT id, reseller_id, document_number FROM deliveries WHERE id = ? LIMIT 1;", [id]);
      const doc = found.values?.[0];
      if (!doc) throw new Error("سند التسليم غير موجود.");
      const linkedReturns = await db.query(
        `SELECT COUNT(*) AS count FROM return_items ri
         INNER JOIN delivery_items di ON di.id = ri.delivery_item_id
         WHERE di.delivery_id = ?;`, [id],
      );
      if (Number(linkedReturns.values?.[0]?.count ?? 0) > 0) {
        throw new Error("لا يمكن حذف سند التسليم لوجود مرتجعات مرتبطة به. احذف المرتجعات المرتبطة أولاً.");
      }
      await db.run("DELETE FROM account_transactions WHERE reference_type = 'delivery' AND reference_id = ?;", [id], false);
      await db.run("DELETE FROM delivery_items WHERE delivery_id = ?;", [id], false);
      await db.run("DELETE FROM deliveries WHERE id = ?;", [id], false);
      await insertAuditLog(db, "delete", "delivery", id, {
        document_number: String(doc.document_number), reseller_id: Number(doc.reseller_id),
      }, new Date().toISOString());
    });
  }

}

export const deliveryRepository = new DeliveryRepository();
