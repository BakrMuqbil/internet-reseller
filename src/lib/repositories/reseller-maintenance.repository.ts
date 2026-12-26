import { runTransaction } from "@/lib/database/transaction";
import { backupService } from "@/lib/backup/backup.service";
import { insertAuditLog } from "./ledger";

export interface ResellerResetResult {
  reseller_id: number;
  deleted_deliveries: number;
  deleted_payments: number;
  deleted_returns: number;
  deleted_transactions: number;
  safety_copy: string;
}

/**
 * الحذف الشامل لنقطة بيع. تُحفظ نسخة أمان قبل المعاملة، ثم يعاد فحص الرصيد
 * داخل المعاملة نفسها قبل حذف أي سجل مالي.
 */
export class ResellerMaintenanceRepository {
  async resetAccount(resellerId: number): Promise<ResellerResetResult> {
    if (!Number.isSafeInteger(resellerId) || resellerId <= 0) {
      throw new Error("رقم نقطة البيع غير صحيح.");
    }

    const { name: safetyCopy } = await backupService.createSafetySnapshot();

    return runTransaction(async (db) => {
        const reseller = await db.query(
          "SELECT id, name FROM resellers WHERE id = ? LIMIT 1;",
          [resellerId],
        );
        if (!reseller.values?.length) throw new Error("نقطة البيع غير موجودة.");

        const balance = await db.query(
          `SELECT COALESCE(SUM(debit), 0) - COALESCE(SUM(credit), 0) AS balance
           FROM account_transactions WHERE reseller_id = ?;`,
          [resellerId],
        );
        const currentBalance = Number(balance.values?.[0]?.balance ?? 0);
        if (currentBalance !== 0) {
          throw new Error(
            `لا يمكن تصفير الحساب. الرصيد الحالي ${currentBalance > 0 ? "مدين" : "دائن"} بمبلغ ${Math.abs(currentBalance).toLocaleString("en-US")} ريال، ويجب أن يساوي صفرًا.`,
          );
        }

        const crossLinks = await db.query(
          `SELECT COUNT(*) AS count
           FROM account_transactions external_entry
           WHERE external_entry.reseller_id <> ?
             AND external_entry.reversal_of IN (
               SELECT id FROM account_transactions WHERE reseller_id = ?
             );`,
          [resellerId, resellerId],
        );
        if (Number(crossLinks.values?.[0]?.count ?? 0) > 0) {
          throw new Error("تعذر التصفير: توجد قيود عكسية قديمة مرتبطة بحساب آخر. يجب معالجة الارتباط قبل الحذف.");
        }

        const counts = await db.query(
          `SELECT
             (SELECT COUNT(*) FROM deliveries WHERE reseller_id = ?) AS deliveries,
             (SELECT COUNT(*) FROM payments WHERE reseller_id = ?) AS payments,
             (SELECT COUNT(*) FROM returns WHERE reseller_id = ?) AS returns,
             (SELECT COUNT(*) FROM account_transactions WHERE reseller_id = ?) AS transactions;`,
          [resellerId, resellerId, resellerId, resellerId],
        );
        const row = counts.values?.[0] ?? {};
        const deletedDeliveries = Number(row.deliveries ?? 0);
        const deletedPayments = Number(row.payments ?? 0);
        const deletedReturns = Number(row.returns ?? 0);
        const deletedTransactions = Number(row.transactions ?? 0);

        // إزالة السجلات التابعة أولاً. لا تُحذف بيانات نقطة البيع أو فئات الكروت.
        await db.run(
          `DELETE FROM return_items
           WHERE return_id IN (SELECT id FROM returns WHERE reseller_id = ?);`,
          [resellerId], false,
        );
        await db.run(
          "DELETE FROM account_transactions WHERE reseller_id = ?;",
          [resellerId], false,
        );
        await db.run(
          "DELETE FROM returns WHERE reseller_id = ?;",
          [resellerId], false,
        );
        await db.run(
          `DELETE FROM delivery_items
           WHERE delivery_id IN (SELECT id FROM deliveries WHERE reseller_id = ?);`,
          [resellerId], false,
        );
        await db.run("DELETE FROM deliveries WHERE reseller_id = ?;", [resellerId], false);
        await db.run("DELETE FROM payments WHERE reseller_id = ?;", [resellerId], false);

        // سجل تدقيق مستقل يثبت إجراء التصفير دون الاحتفاظ بسندات الحساب المحذوفة.
        await insertAuditLog(
          db,
          "reset_account",
          "reseller",
          resellerId,
          {
            reseller_name: String(reseller.values[0].name),
            deleted_deliveries: deletedDeliveries,
            deleted_payments: deletedPayments,
            deleted_returns: deletedReturns,
            deleted_transactions: deletedTransactions,
            safety_copy: safetyCopy,
          },
          new Date().toISOString(),
        );

        const remaining = await db.query(
          `SELECT
             (SELECT COUNT(*) FROM deliveries WHERE reseller_id = ?) +
             (SELECT COUNT(*) FROM payments WHERE reseller_id = ?) +
             (SELECT COUNT(*) FROM returns WHERE reseller_id = ?) +
             (SELECT COUNT(*) FROM account_transactions WHERE reseller_id = ?) AS total;`,
          [resellerId, resellerId, resellerId, resellerId],
        );
        if (Number(remaining.values?.[0]?.total ?? 0) !== 0) {
          throw new Error("لم يكتمل حذف جميع سجلات نقطة البيع. تم التراجع عن العملية.");
        }

        const fk = await db.query("PRAGMA foreign_key_check;");
        if ((fk.values ?? []).length > 0) {
          throw new Error("كشف النظام عن علاقات بيانات غير سليمة. تم التراجع عن التصفير.");
        }

        return {
          reseller_id: resellerId,
          deleted_deliveries: deletedDeliveries,
          deleted_payments: deletedPayments,
          deleted_returns: deletedReturns,
          deleted_transactions: deletedTransactions,
          safety_copy: safetyCopy,
        };
    });
  }
}

export const resellerMaintenanceRepository = new ResellerMaintenanceRepository();
