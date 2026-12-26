import { afterCommit, runRead, runTransaction } from "@/lib/database/transaction";
import { localDate } from "@/lib/utils/date";

import { insertAuditLog, insertLedgerEntry } from "./ledger";
import { containsPattern } from "./like";

import type {
  Reseller,
  ResellerInput,
  ResellerListOptions,
  ResellerStatus,
} from "./reseller.types";

export class ResellerRepository {
  async create(input: ResellerInput): Promise<Reseller> {
    const balanceType = input.opening_balance_type ?? "none";
    const balanceAmount = input.opening_balance_amount ?? 0;

    const resellerId = await runTransaction(async (db) => {
      const now = new Date().toISOString();

      await db.run(
        `INSERT INTO resellers (
          name,
          contact_person,
          phone,
          address,
          notes,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          input.name,
          input.contact_person ?? null,
          input.phone ?? null,
          input.address ?? null,
          input.notes ?? null,
          now,
          now,
        ],
        false,
      );

      const idResult = await db.query(
        "SELECT last_insert_rowid() AS id;",
      );

      const resellerId = Number(idResult.values?.[0]?.id);

      if (!Number.isInteger(resellerId) || resellerId <= 0) {
        throw new Error("تعذر تحديد رقم نقطة البيع بعد إضافته.");
      }

      if (balanceType !== "none" && balanceAmount > 0) {
        const debit =
          balanceType === "debit" ? balanceAmount : 0;

        const credit =
          balanceType === "credit" ? balanceAmount : 0;

        const description =
          balanceType === "debit"
            ? "رصيد افتتاحي مدين"
            : "رصيد افتتاحي دائن";

        const referenceResult = await db.query(
          `SELECT id
           FROM account_transactions
           WHERE reference_type = 'opening_balance'
             AND reference_id = ?
           LIMIT 1;`,
          [resellerId],
        );

        if (referenceResult.values?.length) {
          throw new Error(
            "يوجد رصيد افتتاحي مسجل لهذا نقطة البيع مسبقاً.",
          );
        }

        const date = localDate();

        await insertLedgerEntry(db, {
          reseller_id: resellerId,
          transaction_date: date,
          transaction_type: "opening_balance",
          reference_type: "opening_balance",
          reference_id: resellerId,
          description,
          debit,
          credit,
          created_at: now,
        });

        await insertAuditLog(
          db,
          "create_opening_balance",
          "reseller",
          resellerId,
          { transaction_date: date, debit, credit },
          now,
        );
      }

      return resellerId;
    });

    return afterCommit(() => this.getById(resellerId));
  }

  async getById(id: number): Promise<Reseller | null> {
    const result = await runRead((db) => db.query(
      `SELECT *
       FROM resellers
       WHERE id = ?
       LIMIT 1;`,
      [id],
    ));

    const reseller = result.values?.[0];

    return reseller ? (reseller as Reseller) : null;
  }

  async list(
    options: ResellerListOptions = {},
  ): Promise<Reseller[]> {
    const conditions: string[] = [];
    const values: (string | number)[] = [];

    const search = options.search?.trim();

    if (search) {
      conditions.push(
        "(name LIKE ? ESCAPE '\\' OR contact_person LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\')",
      );

      const searchValue = containsPattern(search);
      values.push(searchValue, searchValue, searchValue);
    }

    if (options.status && options.status !== "all") {
      conditions.push("status = ?");
      values.push(options.status);
    }

    const whereClause =
      conditions.length > 0
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    // دون limit تُعاد كل النقاط (-1 في SQLite = بلا حد)، حتى لا تختفي
    // أي نقطة من قوائم التسليم والتحصيل والتقارير.
    const limit =
      options.limit === undefined
        ? -1
        : Math.min(500, Math.max(1, Math.floor(options.limit)));

    const offset = Math.max(
      0,
      Math.floor(options.offset ?? 0),
    );

    values.push(limit, offset);

    const result = await runRead((db) => db.query(
      `SELECT *
       FROM resellers
       ${whereClause}
       ORDER BY id DESC
       LIMIT ? OFFSET ?;`,
      values,
    ));

    return (result.values ?? []) as Reseller[];
  }

  async update(
    id: number,
    input: ResellerInput,
  ): Promise<Reseller> {
    await runTransaction(async (db) => {
      await db.run(
        `UPDATE resellers
         SET
           name = ?,
           contact_person = ?,
           phone = ?,
           address = ?,
           notes = ?,
           updated_at = ?
         WHERE id = ?;`,
        [
          input.name,
          input.contact_person ?? null,
          input.phone ?? null,
          input.address ?? null,
          input.notes ?? null,
          new Date().toISOString(),
          id,
        ],
        false,
      );
    });

    return afterCommit(() => this.getById(id));
  }

  async setStatus(
    id: number,
    status: ResellerStatus,
  ): Promise<Reseller> {
    await runTransaction(async (db) => {
      await db.run(
        `UPDATE resellers
         SET status = ?, updated_at = ?
         WHERE id = ?;`,
        [status, new Date().toISOString(), id],
        false,
      );
    });

    return afterCommit(() => this.getById(id));
  }
}

export const resellerRepository = new ResellerRepository();