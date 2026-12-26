
import type { SQLiteDBConnection } from "@capacitor-community/sqlite";

import { runRead } from "@/lib/database/transaction";

import { balanceEffect, RESELLER_BALANCES_SQL } from "./balance.sql";

import type {
  DeliveryReport,
  DeliveryReportRow,
  PaymentReport,
  PaymentReportRow,
  PeriodSummaryReport,
  ReportReversalRow,
  ReportDateFilters,
  ResellerBalanceReport,
  ResellerBalanceReportRow,
} from "./report.types";

export class ReportRepository {
  /**
   * إنشاء شروط تصفية التاريخ ونقطة البيع.
   */
  private buildDateConditions(
    dateColumn: string,
    filters: ReportDateFilters,
    resellerColumn?: string
  ): {
    conditions: string[];
    values: (string | number)[];
  } {
    const tableAlias = dateColumn.split(".")[0];
    // السند المعكوس لاحقاً يبقى حركة في فترة تاريخه؛ أثر العكس يُحسب في تاريخ القيد العكسي.
    const conditions: string[] = [`${tableAlias}.status IN ('posted', 'reversed')`];
    const values: (string | number)[] = [];

    if (filters.from_date) {
      conditions.push(`date(${dateColumn}) >= date(?)`);
      values.push(filters.from_date);
    }

    if (filters.to_date) {
      conditions.push(`date(${dateColumn}) <= date(?)`);
      values.push(filters.to_date);
    }

    if (filters.reseller_id && resellerColumn) {
      conditions.push(`${resellerColumn} = ?`);
      values.push(filters.reseller_id);
    }

    return { conditions, values };
  }

  /** السندات المعكوسة خلال الفترة: قيد عكسي واحد لكل سند، بتاريخ العكس. */
  private async readReversals(
    db: SQLiteDBConnection,
    kind: "delivery" | "payment" | "return",
    { from_date, to_date, reseller_id }: ReportDateFilters
  ): Promise<{ count: number; total: number; rows: ReportReversalRow[] }> {
    const table = { delivery: "deliveries", payment: "payments", return: "returns" }[kind];
    const conditions = ["t.transaction_type = ?", "t.reversal_of IS NOT NULL"];
    const values: (string | number)[] = [`${kind}_reversal`];

    if (from_date) {
      conditions.push("date(t.transaction_date) >= date(?)");
      values.push(from_date);
    }

    if (to_date) {
      conditions.push("date(t.transaction_date) <= date(?)");
      values.push(to_date);
    }

    if (reseller_id) {
      conditions.push("t.reseller_id = ?");
      values.push(reseller_id);
    }

    const result = await db.query(
      `SELECT
        doc.id,
        doc.document_number,
        r.name AS reseller_name,
        t.transaction_date AS reversal_date,
        t.debit + t.credit AS amount
      FROM account_transactions t
      INNER JOIN ${table} doc ON doc.id = t.reference_id
      INNER JOIN resellers r ON r.id = t.reseller_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY t.transaction_date DESC, t.id DESC`,
      values
    );

    const rows = (result.values ?? []).map((row) => {
      const item = row as ReportReversalRow;

      return {
        id: Number(item.id),
        document_number: item.document_number,
        reseller_name: item.reseller_name,
        reversal_date: item.reversal_date,
        amount: Number(item.amount),
      };
    });

    return {
      count: rows.length,
      total: rows.reduce((sum, item) => sum + item.amount, 0),
      rows,
    };
  }

  /**
   * تقرير التسليمات خلال فترة.
   */
  getDeliveryReport(
    filters: ReportDateFilters = {}
  ): Promise<DeliveryReport> {
    return runRead((db) => this.readDeliveryReport(db, filters));
  }

  private async readDeliveryReport(
    db: SQLiteDBConnection,
    filters: ReportDateFilters
  ): Promise<DeliveryReport> {
    const { conditions, values } = this.buildDateConditions(
      "d.document_date",
      filters,
      "d.reseller_id"
    );

    const result = await db.query(
      `SELECT
        d.id,
        d.document_number,
        d.reseller_id,
        r.name AS reseller_name,
        d.document_date,
        d.total_amount,
        d.status
      FROM deliveries d
      INNER JOIN resellers r
        ON r.id = d.reseller_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY d.document_date DESC, d.id DESC`,
      values
    );

    const deliveries: DeliveryReportRow[] = (
      result.values ?? []
    ).map((row) => {
      const item = row as DeliveryReportRow;

      return {
        id: Number(item.id),
        document_number: item.document_number,
        reseller_id: Number(item.reseller_id),
        reseller_name: item.reseller_name,
        document_date: item.document_date,
        total_amount: Number(item.total_amount),
        status: item.status,
      };
    });

    const reversed = await this.readReversals(db, "delivery", filters);
    const total_amount = deliveries.reduce(
      (sum, item) => sum + item.total_amount,
      0
    );

    return {
      total_count: deliveries.length,
      total_amount,
      reversed_count: reversed.count,
      reversed_amount: reversed.total,
      net_amount: total_amount - reversed.total,
      deliveries,
      reversals: reversed.rows,
    };
  }

  /**
   * تقرير التحصيلات خلال فترة.
   */
  getPaymentReport(
    filters: ReportDateFilters = {}
  ): Promise<PaymentReport> {
    return runRead((db) => this.readPaymentReport(db, filters));
  }

  private async readPaymentReport(
    db: SQLiteDBConnection,
    filters: ReportDateFilters
  ): Promise<PaymentReport> {
    const { conditions, values } = this.buildDateConditions(
      "p.payment_date",
      filters,
      "p.reseller_id"
    );

    const result = await db.query(
      `SELECT
        p.id,
        p.document_number,
        p.reseller_id,
        r.name AS reseller_name,
        p.payment_date,
        p.amount,
        p.payment_method,
        p.status
      FROM payments p
      INNER JOIN resellers r
        ON r.id = p.reseller_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY p.payment_date DESC, p.id DESC`,
      values
    );

    const payments: PaymentReportRow[] = (
      result.values ?? []
    ).map((row) => {
      const item = row as PaymentReportRow;

      return {
        id: Number(item.id),
        document_number: item.document_number,
        reseller_id: Number(item.reseller_id),
        reseller_name: item.reseller_name,
        payment_date: item.payment_date,
        amount: Number(item.amount),
        payment_method: item.payment_method,
        status: item.status,
      };
    });

    const reversed = await this.readReversals(db, "payment", filters);
    const total_amount = payments.reduce(
      (sum, item) => sum + item.amount,
      0
    );

    return {
      total_count: payments.length,
      total_amount,
      reversed_count: reversed.count,
      reversed_amount: reversed.total,
      net_amount: total_amount - reversed.total,
      payments,
      reversals: reversed.rows,
    };
  }

  /**
   * تقرير الأرصدة الحالية (كل القيود المسجلة)، لجميع النقاط أو لنقطة واحدة.
   * لا يتأثر بفلتر التاريخ.
   */
  async getResellerBalanceReport(
    filters: Pick<ReportDateFilters, "reseller_id"> = {}
  ): Promise<ResellerBalanceReport> {
    const result = await runRead((db) =>
      db.query(
        `SELECT * FROM (${RESELLER_BALANCES_SQL})
        ${filters.reseller_id ? "WHERE reseller_id = ?" : ""}
        ORDER BY balance DESC, reseller_name COLLATE NOCASE ASC`,
        filters.reseller_id ? [filters.reseller_id] : []
      )
    );

    const balances: ResellerBalanceReportRow[] = (
      result.values ?? []
    ).map((row) => {
      const item = row as ResellerBalanceReportRow;

      return {
        reseller_id: Number(item.reseller_id),
        reseller_name: item.reseller_name,
        total_debit: Number(item.total_debit),
        total_credit: Number(item.total_credit),
        balance: Number(item.balance),
      };
    });

    const debtors = balances.filter((item) => item.balance > 0);
    const creditors = balances.filter((item) => item.balance < 0);
    const balanced = balances.filter((item) => item.balance === 0);

    return {
      total_resellers: balances.length,
      debtor_count: debtors.length,
      creditor_count: creditors.length,
      balanced_count: balanced.length,
      total_debt: debtors.reduce(
        (sum, item) => sum + item.balance,
        0
      ),
      total_credit_balance: creditors.reduce(
        (sum, item) => sum + Math.abs(item.balance),
        0
      ),
      balances,
    };
  }

  /** عدد وإجمالي السندات الأصلية المعتمدة في الفترة (ولو عُكست لاحقاً)، دون تحميل صفوفها. */
  private async readTotals(
    db: SQLiteDBConnection,
    table: "deliveries" | "payments" | "returns",
    dateColumn: string,
    amountColumn: "total_amount" | "amount",
    filters: ReportDateFilters
  ): Promise<{ count: number; total: number }> {
    const alias = dateColumn.split(".")[0];
    const { conditions, values } = this.buildDateConditions(
      dateColumn,
      filters,
      `${alias}.reseller_id`
    );

    // كما كان: التسليمات والتحصيلات ترتبط بنقاط البيع مثل تقاريرها التفصيلية،
    // والمرتجعات تُجمع من جدولها وحده.
    const join =
      table === "returns"
        ? ""
        : `INNER JOIN resellers r ON r.id = ${alias}.reseller_id`;

    const result = await db.query(
      `SELECT COUNT(*) AS count, COALESCE(SUM(${alias}.${amountColumn}), 0) AS total
      FROM ${table} ${alias}
      ${join}
      WHERE ${conditions.join(" AND ")}`,
      values
    );

    return {
      count: Number(result.values?.[0]?.count ?? 0),
      total: Number(result.values?.[0]?.total ?? 0),
    };
  }

  /**
   * حركة الحساب خلال الفترة من account_transactions، بقواعد كشف الحساب نفسها:
   * الافتتاحي = ما قبل الفترة + قيود الرصيد الافتتاحي، ولا يدخل في المدين أو الدائن.
   * تشمل القيود العكسية في تاريخ العكس.
   */
  private async readAccountMovement(
    db: SQLiteDBConnection,
    { from_date, to_date, reseller_id }: ReportDateFilters
  ): Promise<PeriodSummaryReport["account"]> {
    const conditions: string[] = [];
    const values: (string | number)[] = [from_date ?? ""];

    if (to_date) {
      conditions.push("transaction_date <= ?");
      values.push(to_date);
    }

    if (reseller_id) {
      conditions.push("reseller_id = ?");
      values.push(reseller_id);
    }

    // دون تاريخ بداية تكون القيمة "" ولا يسبقها أي تاريخ.
    const result = await db.query(
      `SELECT
        COALESCE(SUM(CASE WHEN opening THEN debit - credit ELSE 0 END), 0) AS opening,
        COALESCE(SUM(CASE WHEN opening THEN 0 ELSE debit END), 0) AS debit,
        COALESCE(SUM(CASE WHEN opening THEN 0 ELSE credit END), 0) AS credit
      FROM (
        SELECT debit, credit,
          (transaction_date < ? OR transaction_type = 'opening_balance') AS opening
        FROM account_transactions
        ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
      )`,
      values
    );

    const row = result.values?.[0];
    const opening_balance = Number(row?.opening ?? 0);
    const total_debit = Number(row?.debit ?? 0);
    const total_credit = Number(row?.credit ?? 0);

    return {
      opening_balance,
      total_debit,
      total_credit,
      closing_balance: opening_balance + balanceEffect(total_debit, total_credit),
    };
  }

  /**
   * ملخص الفترة: السندات الأصلية، والمعكوسة، وصافي أثرهما، وحركة الحساب من القيود.
   */
  getPeriodSummary(
    filters: ReportDateFilters = {}
  ): Promise<PeriodSummaryReport> {
    return runRead(async (db) => {
      const deliveries = await this.readTotals(
        db, "deliveries", "d.document_date", "total_amount", filters
      );
      const payments = await this.readTotals(
        db, "payments", "p.payment_date", "amount", filters
      );
      const returns = await this.readTotals(
        db, "returns", "rt.return_date", "total_amount", filters
      );

      const account = await this.readAccountMovement(db, filters);
      const reversed = {
        deliveries: await this.readReversals(db, "delivery", filters),
        payments: await this.readReversals(db, "payment", filters),
        returns: await this.readReversals(db, "return", filters),
      };

      return {
        account,
        reversed_deliveries: reversed.deliveries.total,
        reversed_deliveries_count: reversed.deliveries.count,
        reversed_payments: reversed.payments.total,
        reversed_payments_count: reversed.payments.count,
        reversed_returns: reversed.returns.total,
        reversed_returns_count: reversed.returns.count,
        from_date: filters.from_date ?? null,
        to_date: filters.to_date ?? null,
        total_deliveries: deliveries.total,
        deliveries_count: deliveries.count,
        total_payments: payments.total,
        payments_count: payments.count,
        total_returns: returns.total,
        returns_count: returns.count,
        net_movement:
          deliveries.total - reversed.deliveries.total -
          (payments.total - reversed.payments.total) -
          (returns.total - reversed.returns.total),
      };
    });
  }
}

export const reportRepository = new ReportRepository();
