/**
 * التعريف الوحيد للرصيد: مجموع المدين - مجموع الدائن من account_transactions.
 * موجب = مدين (على نقطة البيع)، سالب = دائن (لها)، صفر = متوازن.
 */
export const balanceEffect = (debit: number, credit: number): number =>
  debit - credit;

/** صف لكل نقطة بيع، بما فيها التي لا تملك حركات. */
export const RESELLER_BALANCES_SQL = `SELECT
  r.id AS reseller_id,
  r.name AS reseller_name,
  COALESCE(SUM(t.debit), 0) AS total_debit,
  COALESCE(SUM(t.credit), 0) AS total_credit,
  COALESCE(SUM(t.debit), 0) - COALESCE(SUM(t.credit), 0) AS balance
FROM resellers r
LEFT JOIN account_transactions t
  ON t.reseller_id = r.id
GROUP BY r.id, r.name`;
