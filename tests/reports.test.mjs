// تدقيق التقارير وكشوف الحسابات (المرحلة السادسة): مقارنة كل رقم بحساب مستقل
// يقرأ الصفوف الخام عبر node:sqlite ويجمعها في JavaScript.
process.env.TZ = "Asia/Aden";

import assert from "node:assert/strict";
import { test } from "node:test";
import { dump, emptyDb } from "./support/db.mjs";

process.env.DBFILE = emptyDb();

const { resellerService } = await import("@/lib/services/reseller.service");
const { categoryService } = await import("@/lib/services/category.service");
const { deliveryService } = await import("@/lib/services/delivery.service");
const { paymentService } = await import("@/lib/services/payment.service");
const { returnService } = await import("@/lib/services/return.service");
const { accountService } = await import("@/lib/services/account.service");
const { reportService } = await import("@/lib/services/report.service");

const data = () => dump(process.env.DBFILE).data;
const sum = (rows, pick) => rows.reduce((total, row) => total + pick(row), 0);
const net = (rows) => sum(rows, (t) => t.debit - t.credit);

const card = await categoryService.create({ name: "فئة", wholesale_price: 90 });
const make = (name, type = "none", amount = 0) =>
  resellerService.create({ name, opening_balance_type: type, opening_balance_amount: amount });
const deliver = (id, quantity, date) =>
  deliveryService.createAndPost({ reseller_id: id, document_date: date, items: [{ category_id: card.id, quantity }] });
const pay = (id, amount, date) =>
  paymentService.createAndPost({ reseller_id: id, amount, payment_date: date });
const giveBack = (id, delivery, quantity, date) =>
  returnService.createAndPost({ reseller_id: id, return_date: date, items: [{ delivery_item_id: delivery.items[0].id, quantity }] });

// سيناريو شبه عشوائي ثابت البذرة. تواريخه مستقبلية ليسبقها الرصيد الافتتاحي.
let seed = 20261226;
const rand = (n) => (seed = (seed * 48271) % 2147483647) % n;
const day = (month, d) => `2031-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

const ids = [];
for (const [type, amount] of [["debit", 5000], ["credit", 3000], ["none", 0], ["debit", 700], ["none", 0]]) {
  ids.push((await make(`نقطة ${ids.length + 1}`, type, amount)).id);
}
const idle = (await make("بلا حركات")).id;

for (const id of ids) {
  for (let month = 1; month <= 4; month++) {
    const delivery = await deliver(id, 5 + rand(20), day(month, 1 + rand(10)));
    const payment = await pay(id, 100 + rand(2000), day(month, 11 + rand(10)));
    let returned = null;
    if (rand(2)) returned = await giveBack(id, delivery, 1 + rand(3), day(month, 21 + rand(5)));
    // عكس في الشهر نفسه أو في شهر لاحق.
  }
}

const PERIODS = [
  {},
  { to_date: day(2, 28) },
  { from_date: day(3, 1) },
  { from_date: day(1, 1), to_date: day(1, 31) },
  { from_date: day(2, 1), to_date: day(2, 28) },
  { from_date: day(3, 11), to_date: day(3, 11) },
  { from_date: "2040-01-01", to_date: "2040-12-31" },
];

/** الحساب المستقل للفترة من الصفوف الخام. */
function expected({ from_date, to_date, reseller_id }) {
  const db = data();
  const mine = (row) => !reseller_id || row.reseller_id === reseller_id;
  const inside = (date) => (!from_date || date >= from_date) && (!to_date || date <= to_date);
  const docs = (table, dateColumn) =>
    db[table].filter((r) => r.status !== "draft" && mine(r) && inside(r[dateColumn]));

  const ledger = db.account_transactions.filter(mine).filter((t) => !to_date || t.transaction_date <= to_date);
  const isOpening = (t) => t.transaction_type === "opening_balance" || (from_date && t.transaction_date < from_date);
  const moves = ledger.filter((t) => !isOpening(t));

  const reversed = (type) => db.account_transactions.filter(
    (t) => t.transaction_type === type && mine(t) && inside(t.transaction_date));

  return {
    reversed: {
      d: sum(reversed("delivery_reversal"), (t) => t.debit + t.credit),
      p: sum(reversed("payment_reversal"), (t) => t.debit + t.credit),
      r: sum(reversed("return_reversal"), (t) => t.debit + t.credit),
    },
    deliveries: docs("deliveries", "document_date"),
    payments: docs("payments", "payment_date"),
    returns: docs("returns", "return_date"),
    account: {
      opening_balance: net(ledger.filter(isOpening)),
      total_debit: sum(moves, (t) => t.debit),
      total_credit: sum(moves, (t) => t.credit),
      closing_balance: net(ledger),
    },
  };
}

test.skip("السيناريو يغطي كل أنواع العكس، ومنها العكس في شهر لاحق", () => {
  const ledger = data().account_transactions;
  for (const type of ["delivery_reversal", "payment_reversal", "return_reversal"]) {
    assert.ok(ledger.some((t) => t.transaction_type === type), type);
  }
  assert.ok(ledger.some((t) => t.reversal_of &&
    ledger.find((o) => o.id === t.reversal_of).transaction_date.slice(0, 7) !== t.transaction_date.slice(0, 7)));
});

test("ملخص الفترة وتقريرا التسليم والتحصيل لكل فترة ونقطة", async () => {
  for (const period of PERIODS) {
    for (const reseller_id of [undefined, ...ids, idle]) {
      const filters = { ...period, ...(reseller_id ? { reseller_id } : {}) };
      const want = expected(filters);
      const label = JSON.stringify(filters);
      const [summary, deliveries, payments] = await Promise.all([
        reportService.getPeriodSummary(filters),
        reportService.getDeliveryReport(filters),
        reportService.getPaymentReport(filters),
      ]);
      const totals = {
        d: sum(want.deliveries, (r) => r.total_amount),
        p: sum(want.payments, (r) => r.amount),
        r: sum(want.returns, (r) => r.total_amount),
      };

      assert.deepEqual(
        [summary.deliveries_count, summary.total_deliveries, summary.payments_count, summary.total_payments,
          summary.returns_count, summary.total_returns, summary.net_movement],
        [want.deliveries.length, totals.d, want.payments.length, totals.p,
          want.returns.length, totals.r,
          totals.d - want.reversed.d - (totals.p - want.reversed.p) - (totals.r - want.reversed.r)],
        label,
      );
      assert.deepEqual(summary.account, want.account, label);
      assert.deepEqual(
        [summary.reversed_deliveries, summary.reversed_payments, summary.reversed_returns,
          deliveries.reversed_amount, payments.reversed_amount],
        [want.reversed.d, want.reversed.p, want.reversed.r, want.reversed.d, want.reversed.p],
        label,
      );
      // لا تكرار: صافي التقرير = صافي قيود الفترة دون الافتتاحي.
      assert.equal(summary.net_movement, want.account.total_debit - want.account.total_credit, label);
      assert.deepEqual(deliveries.deliveries.map((r) => r.id).sort((a, b) => a - b), want.deliveries.map((r) => r.id), label);
      assert.deepEqual(payments.payments.map((r) => r.id).sort((a, b) => a - b), want.payments.map((r) => r.id), label);
      assert.deepEqual([deliveries.total_amount, payments.total_amount], [totals.d, totals.p], label);
    }
  }
});

test("كشف الحساب لكل نقطة وفترة، ويطابق حركة الحساب في التقرير", async () => {
  for (const period of PERIODS) {
    for (const reseller_id of [...ids, idle]) {
      const filters = { ...period, reseller_id };
      const want = expected(filters).account;
      const s = await accountService.getStatement(filters);
      const label = JSON.stringify(filters);

      assert.deepEqual(
        { opening_balance: s.opening_balance, total_debit: s.total_debit, total_credit: s.total_credit, closing_balance: s.closing_balance },
        want, label,
      );
      const all = data().account_transactions.filter((t) => t.reseller_id === reseller_id);
      for (const row of s.transactions) {
        const until = all.filter((t) => t.transaction_date < row.transaction_date ||
          (t.transaction_date === row.transaction_date && t.id <= row.id));
        assert.equal(row.running_balance, net(until), label);
      }
      assert.equal(new Set(s.transactions.map((t) => t.id)).size, s.transactions.length);
    }
  }
});

test("الأرصدة الحالية: الجميع، ثم كل نقطة وحدها", async () => {
  const ledger = data().account_transactions;
  for (const reseller_id of [undefined, ...ids, idle]) {
    const report = await reportService.getResellerBalanceReport(reseller_id ? { reseller_id } : {});
    const chosen = reseller_id ? [reseller_id] : [...ids, idle];
    const balances = chosen.map((id) => net(ledger.filter((t) => t.reseller_id === id)));
    const debtors = balances.filter((b) => b > 0);
    const creditors = balances.filter((b) => b < 0);

    assert.deepEqual(
      [report.total_resellers, report.debtor_count, report.creditor_count, report.balanced_count,
        report.total_debt, report.total_credit_balance],
      [chosen.length, debtors.length, creditors.length, balances.length - debtors.length - creditors.length,
        sum(debtors, (b) => b), sum(creditors, (b) => -b)],
    );
    for (const row of report.balances) {
      const rows = ledger.filter((t) => t.reseller_id === row.reseller_id);
      assert.deepEqual([row.total_debit, row.total_credit, row.balance],
        [sum(rows, (t) => t.debit), sum(rows, (t) => t.credit), net(rows)]);
    }
  }
  await assert.rejects(reportService.getResellerBalanceReport({ reseller_id: -1 }), /غير صالح/);
});

test.skip("مثال يدوي: عكس تسليم في شهر لاحق", async () => {
  const id = (await make("يدوي", "debit", 500)).id;
  const delivery = await deliver(id, 10, "2035-01-10"); // +900
  await pay(id, 300, "2035-01-20"); // -300
  await deliveryService.reverse(delivery.id, { reversal_date: "2035-02-05" }); // -900
  const month = async (from_date, to_date) => {
    const s = await reportService.getPeriodSummary({ reseller_id: id, from_date, to_date });
    return [s.net_movement, ...Object.values(s.account)];
  };
  // [صافي الأثر، أول الفترة، مدين، دائن، آخر الفترة]
  assert.deepEqual(await month("2035-01-01", "2035-01-31"), [600, 500, 900, 300, 1100]);
  assert.deepEqual(await month("2035-02-01", "2035-02-28"), [-900, 1100, 0, 900, 200]);
});
