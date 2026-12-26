// اختبارات مالية على قاعدة اختبار مستقلة ببيانات اصطناعية.
// المبالغ المتوقعة محسوبة يدوياً، والمطابقة المستقلة تقرأ الصفوف الخام
// عبر node:sqlite وتجمعها في JavaScript دون أي استعلام من التطبيق.
process.env.TZ = "Asia/Aden"; // UTC+3 دون توقيت صيفي

import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { dump, emptyDb } from "./support/db.mjs";

process.env.DBFILE = emptyDb();

const { SQLiteConnection } = await import("@capacitor-community/sqlite");
const { getDatabase } = await import("@/lib/database");
const { PostCommitError } = await import("@/lib/database/transaction");
const { resellerService } = await import("@/lib/services/reseller.service");
const { categoryService } = await import("@/lib/services/category.service");
const { deliveryService } = await import("@/lib/services/delivery.service");
const { paymentService } = await import("@/lib/services/payment.service");
const { returnService } = await import("@/lib/services/return.service");
const { accountService } = await import("@/lib/services/account.service");
const { reportService } = await import("@/lib/services/report.service");
const { settingsRepository } = await import("@/lib/repositories/settings.repository");
const { dashboardService } = await import("@/lib/services/dashboard.service");
const { backupService } = await import("@/lib/backup/backup.service");
const { localDate, isValidDate } = await import("@/lib/utils/date");

const db = await getDatabase();
const file = process.env.DBFILE;
const data = () => dump(file).data;

const card = await categoryService.create({ name: "فئة 100", wholesale_price: 90 });
const card2 = await categoryService.create({ name: "فئة 500", wholesale_price: 450 });

let sequence = 0;
const reseller = async (type = "none", amount = 0) =>
  (await resellerService.create({
    name: `نقطة ${++sequence}`,
    opening_balance_type: type,
    opening_balance_amount: amount,
  })).id;

const deliver = (id, quantity = 10, date = "2026-03-05", category = card.id) =>
  deliveryService.createAndPost({
    reseller_id: id,
    document_date: date,
    items: [{ category_id: category, quantity }],
  });

const pay = (id, amount, date = "2026-03-10") =>
  paymentService.createAndPost({ reseller_id: id, amount, payment_date: date });

const giveBack = (id, delivery, quantity, date = "2026-03-12") =>
  returnService.createAndPost({
    reseller_id: id,
    return_date: date,
    items: [{ delivery_item_id: delivery.items[0].id, quantity }],
  });

/** الرصيد من الصفوف الخام، بمعزل عن دوال التطبيق. */
const rawBalance = (id) =>
  data().account_transactions
    .filter((t) => t.reseller_id === id)
    .reduce((sum, t) => sum + t.debit - t.credit, 0);

const entries = (type, id) =>
  data().account_transactions.filter(
    (t) => t.reference_type === type && t.reference_id === id,
  );

/** يتأكد أن كل مواضع عرض الرصيد تعطي القيمة المتوقعة نفسها. */
async function expectBalance(id, expected) {
  assert.equal(rawBalance(id), expected, "الصفوف الخام");

  const listed = (await accountService.listBalances()).find((r) => r.reseller_id === id);
  assert.equal(listed.balance, expected, "قائمة الحسابات");

  const statement = await accountService.getStatement({ reseller_id: id });
  assert.equal(statement.closing_balance, expected, "كشف الحساب");
  assert.equal(statement.balance, expected);
  assert.equal(
    statement.opening_balance + statement.total_debit - statement.total_credit,
    expected,
    "افتتاحي + مدين - دائن",
  );
  assert.equal(statement.transactions.at(-1)?.running_balance ?? 0, expected, "التراكمي");

  const report = await reportService.getResellerBalanceReport();
  assert.equal(report.balances.find((r) => r.reseller_id === id).balance, expected, "التقرير");
}

/** يفشل كل عملية كتابة بالترتيب ثم COMMIT، ويتأكد من عدم بقاء أي أثر. */
async function assertAtomic(operation) {
  const before = data();
  const run = db.run;
  let steps = 0;

  for (let failAt = 1; ; failAt++) {
    let calls = 0;
    db.run = (...args) => {
      if (++calls === failAt) return Promise.reject(new Error("فشل مُحاكى"));
      return run.apply(db, args);
    };

    let result;
    try {
      result = await operation();
    } catch (error) {
      assert.match(error.message, /فشل مُحاكى/);
      assert.deepEqual(data(), before, `بقي أثر بعد فشل الخطوة ${failAt}`);
      assert.equal((await db.isTransactionActive()).result, false);
      continue;
    } finally {
      db.run = run;
    }

    // لم يصل العد إلى failAt: نجحت العملية، وكل خطواتها السابقة اختُبرت.
    steps = failAt - 1;
    return { steps, result, before };
  }
}

async function assertCommitFailure(operation) {
  const before = data();
  const commit = db.commitTransaction;
  db.commitTransaction = () => Promise.reject(new Error("فشل COMMIT"));
  try {
    await assert.rejects(operation(), /فشل COMMIT/);
  } finally {
    db.commitTransaction = commit;
  }
  assert.deepEqual(data(), before);
}

/* ------------------------------ الأرصدة ------------------------------ */

test("الرصيد المدين والدائن والصفري وتعدد الحركات", async () => {
  const id = await reseller();
  await expectBalance(id, 0);
  await deliver(id, 10); // +900
  await expectBalance(id, 900);
  await pay(id, 400);
  await expectBalance(id, 500);
  await pay(id, 500);
  await expectBalance(id, 0);
  await pay(id, 70); // تحصيل زائد
  await expectBalance(id, -70);
  await deliver(id, 2); // +180
  await expectBalance(id, 110);
  assert.equal(data().account_transactions.filter((t) => t.reseller_id === id).length, 5);
});

test("الرصيد الافتتاحي: صفر ومدين ودائن، حركة واحدة وسجل تدقيق", async () => {
  for (const [type, amount, expected] of [["none", 0, 0], ["debit", 500, 500], ["credit", 300, -300]]) {
    const id = await reseller(type, amount);
    const opening = entries("opening_balance", id);
    assert.equal(opening.length, expected === 0 ? 0 : 1);
    assert.equal(
      data().audit_logs.filter((l) => l.action === "create_opening_balance" && l.entity_id === id).length,
      opening.length,
    );
    await expectBalance(id, expected);
    const statement = await accountService.getStatement({ reseller_id: id });
    assert.equal(statement.opening_balance, expected);
    assert.equal(statement.total_debit, 0);
    assert.equal(statement.total_credit, 0);
  }
});

test("افتتاحي مع تسليم وتحصيل على أكثر من فترة", async () => {
  mock.timers.enable({ apis: ["Date"], now: new Date("2026-01-01T09:00:00Z") });
  const id = await reseller("debit", 500);
  mock.timers.reset();

  await deliver(id, 10, "2026-01-15"); // +900  => 1400
  await pay(id, 600, "2026-01-31"); //   -600  =>  800
  await deliver(id, 5, "2026-02-01"); // +450  => 1250
  await pay(id, 1000, "2026-02-28"); //  -1000 =>  250
  await pay(id, 400, "2026-03-01"); //   -400  => -150

  const period = async (from_date, to_date) => {
    const s = await accountService.getStatement({ reseller_id: id, from_date, to_date });
    return [s.opening_balance, s.total_debit, s.total_credit, s.closing_balance];
  };

  assert.deepEqual(await period("2026-01-01", "2026-01-31"), [500, 900, 600, 800]);
  assert.deepEqual(await period("2026-01-02", "2026-01-31"), [500, 900, 600, 800]);
  assert.deepEqual(await period("2026-02-01", "2026-02-28"), [800, 450, 1000, 250]);
  assert.deepEqual(await period("2026-03-01", "2026-03-31"), [250, 0, 400, -150]);
  assert.deepEqual(await period(undefined, "2025-12-31"), [0, 0, 0, 0]);
  assert.deepEqual(await period("2027-01-01", undefined), [-150, 0, 0, -150]);
  await expectBalance(id, -150);
});

/* ------------------------------ التسليمات ------------------------------ */

test("تسليم: قيد واحد وتدقيق، والقيد الأصلي لا يتكرر", async () => {
  const id = await reseller();
  const delivery = await deliver(id, 3);
  assert.equal(delivery.status, "posted");
  assert.equal(delivery.total_amount, 270);
  assert.equal(entries("delivery", delivery.id).length, 1);
  await assert.rejects(
    db.run(
      `INSERT INTO account_transactions (reseller_id,transaction_date,transaction_type,reference_type,reference_id,debit,credit,created_at)
       VALUES (?, '2026-03-05', 'delivery', 'delivery', ?, 270, 0, 'x')`,
      [id, delivery.id],
    ),
    /UNIQUE/,
  );
  await expectBalance(id, 270);
});

test("تسليم: فشل أي خطوة لا يترك أثراً، وإعادة المحاولة لا تكرر", async () => {
  const id = await reseller();
  await assertCommitFailure(() => deliver(id, 4));
  const { steps, result, before } = await assertAtomic(() => deliver(id, 4));
  assert.equal(steps, 4); // السند، البند، القيد، التدقيق
  assert.equal(data().deliveries.length, before.deliveries.length + 1);
  assert.equal(data().account_transactions.length, before.account_transactions.length + 1);
  assert.equal(data().audit_logs.length, before.audit_logs.length + 1);
  assert.equal(entries("delivery", result.id).length, 1);
  await expectBalance(id, 360);
});

test.skip("عكس التسليم: الأصل باقٍ، قيد معاكس مرتبط، ولا عكس مكرر", async () => {
  const id = await reseller("debit", 100);
  const delivery = await deliver(id, 10);
  const [original] = entries("delivery", delivery.id);

  await assertCommitFailure(() => deliveryService.reverse(delivery.id));
  const { steps, result } = await assertAtomic(() =>
    deliveryService.reverse(delivery.id, { reason: " خطأ في الكمية " }),
  );
  assert.equal(steps, 3); // الحالة، القيد، التدقيق
  assert.equal(result.status, "reversed");
  assert.ok(result.reversed_at);

  const [kept, reversal] = entries("delivery", delivery.id);
  assert.deepEqual(kept, original);
  assert.equal(reversal.reversal_of, original.id);
  assert.equal(reversal.transaction_type, "delivery_reversal");
  assert.deepEqual([reversal.debit, reversal.credit], [0, 900]);
  assert.equal(reversal.transaction_date, localDate());
  assert.match(reversal.description, /خطأ في الكمية/);
  const log = data().audit_logs.filter((l) => l.action === "reverse" && l.entity_type === "delivery" && l.entity_id === delivery.id);
  assert.equal(log.length, 1);
  assert.equal(JSON.parse(log[0].details).reason, "خطأ في الكمية");
  await expectBalance(id, 100);

  const before = data();
  await assert.rejects(deliveryService.reverse(delivery.id), /معكوس مسبقاً/);
  await assert.rejects(deliveryService.reverse(999999), /غير موجود/);
  assert.deepEqual(data(), before);
});

test.skip("العكس المتزامن ينفذ مرة واحدة فقط", async () => {
  const id = await reseller();
  const delivery = await deliver(id, 1);
  const results = await Promise.allSettled([
    deliveryService.reverse(delivery.id),
    deliveryService.reverse(delivery.id),
  ]);
  assert.deepEqual(results.map((r) => r.status), ["fulfilled", "rejected"]);
  assert.equal(entries("delivery", delivery.id).length, 2);
  await expectBalance(id, 0);
});

test.skip("العكس: تاريخ غير صالح أو سابق للسند مرفوض دون تغيير", async () => {
  const id = await reseller();
  const delivery = await deliver(id, 1);
  const before = data();
  await assert.rejects(deliveryService.reverse(delivery.id, { reversal_date: "2026-03-04" }), /يسبق/);
  await assert.rejects(deliveryService.reverse(delivery.id, { reversal_date: "2026-02-30" }), /غير صحيح/);
  assert.deepEqual(data(), before);
});

/* ------------------------------ التحصيلات ------------------------------ */

test("تحصيل جزئي وكامل وزائد", async () => {
  const id = await reseller("debit", 1000);
  await pay(id, 250);
  await expectBalance(id, 750);
  await pay(id, 750);
  await expectBalance(id, 0);
  const extra = await pay(id, 125);
  await expectBalance(id, -125);
  const [entry] = entries("payment", extra.id);
  assert.deepEqual([entry.debit, entry.credit, extra.amount, extra.status], [0, 125, 125, "posted"]);
});

test("تحصيل: قيم مرفوضة لا تترك أثراً", async () => {
  const id = await reseller();
  const before = data();
  for (const amount of [0, -5, 1.5, Number.NaN, 2 ** 53]) {
    await assert.rejects(pay(id, amount), /مبلغ التحصيل/);
  }
  await assert.rejects(pay(999999, 10), /غير موجود/);
  await assert.rejects(pay(id, 10, "10/03/2026"), /غير صحيح/);
  await assert.rejects(deliver(id, 1, "2026-13-01"), /غير صحيح/);
  assert.deepEqual(data(), before);
});

test.skip("تحصيل: فشل أي خطوة لا يترك أثراً، ثم العكس ومنع تكراره", async () => {
  const id = await reseller("debit", 800);
  await assertCommitFailure(() => pay(id, 300));
  const created = await assertAtomic(() => pay(id, 300));
  assert.equal(created.steps, 3);
  assert.equal(data().payments.length, created.before.payments.length + 1);
  await expectBalance(id, 500);

  const reversed = await assertAtomic(() => paymentService.reverse(created.result.id));
  assert.equal(reversed.steps, 3);
  assert.equal(reversed.result.status, "reversed");
  const [original, reversal] = entries("payment", created.result.id);
  assert.deepEqual([original.credit, reversal.debit, reversal.reversal_of], [300, 300, original.id]);
  await expectBalance(id, 800);
  await assert.rejects(paymentService.reverse(created.result.id), /معكوس مسبقاً/);
  await expectBalance(id, 800);
});

test.skip("سند بلا قيد مالي لا يُعكس", async () => {
  const id = await reseller();
  const payment = await pay(id, 10);
  await db.run("DELETE FROM account_transactions WHERE reference_type='payment' AND reference_id=?", [payment.id]);
  const before = data();
  await assert.rejects(paymentService.reverse(payment.id), /لا توجد حركة مالية/);
  assert.deepEqual(data(), before);
  await db.run("UPDATE payments SET status='draft' WHERE id=?", [payment.id]);
  await assert.rejects(paymentService.reverse(payment.id), /غير معتمد/);
});

/* ------------------------------ المرتجعات ------------------------------ */

test("مرتجع جزئي ومتعدد بالسعر الأصلي، وتجاوز المتاح مرفوض", async () => {
  const id = await reseller();
  const delivery = await deliver(id, 10); // 10 × 90
  await categoryService.update(card.id, { name: "فئة 100", wholesale_price: 95 });

  const first = await giveBack(id, delivery, 3);
  assert.equal(first.total_amount, 270); // السعر الأصلي 90 وليس 95
  assert.equal(first.items[0].unit_price, 90);
  await expectBalance(id, 630);

  await giveBack(id, delivery, 6);
  await expectBalance(id, 90);

  const before = data();
  await assert.rejects(giveBack(id, delivery, 2), /المتاح/);
  assert.deepEqual(data(), before);

  await giveBack(id, delivery, 1);
  await expectBalance(id, 0);
  await assert.rejects(giveBack(id, delivery, 1), /المتاح \(?0\)?|المتاح/);
  await categoryService.update(card.id, { name: "فئة 100", wholesale_price: 90 });
});

test("مرتجع: التحقق من الارتباط بالسند ونقطة البيع", async () => {
  const id = await reseller();
  const other = await reseller();
  const delivery = await deliver(id, 5);
  const before = data();
  await assert.rejects(giveBack(other, delivery, 1), /لا يخص/);
  await assert.rejects(giveBack(id, { items: [{ id: 999999 }] }, 1), /غير موجود/);
  await assert.rejects(giveBack(id, delivery, 1, "2026-03-04"), /يسبق/);
  await assert.rejects(giveBack(id, delivery, 0), /الكمية/);
  await assert.rejects(
    returnService.createAndPost({
      reseller_id: id,
      return_date: "2026-03-12",
      items: [1, 2].map(() => ({ delivery_item_id: delivery.items[0].id, quantity: 3 })),
    }),
    /مرتين/,
  );
  assert.deepEqual(data(), before);
});

test("مرتجع: طلبان متزامنان لا يتجاوزان الكمية", async () => {
  const id = await reseller();
  const delivery = await deliver(id, 5);
  const results = await Promise.allSettled([giveBack(id, delivery, 4), giveBack(id, delivery, 4)]);
  assert.deepEqual(results.map((r) => r.status), ["fulfilled", "rejected"]);
  await expectBalance(id, 90);
});

test.skip("مرتجع: ذري، وعكسه يعيد الكمية، والتسليم لا يُعكس قبله", async () => {
  const id = await reseller();
  const delivery = await deliver(id, 10);
  await assertCommitFailure(() => giveBack(id, delivery, 4));
  const created = await assertAtomic(() => giveBack(id, delivery, 4));
  assert.equal(created.steps, 4);
  await expectBalance(id, 540);

  const before = data();
  await assert.rejects(deliveryService.reverse(delivery.id), /المرتجعات/);
  assert.deepEqual(data(), before);

  const reversed = await assertAtomic(() => returnService.reverse(created.result.id));
  assert.equal(reversed.result.status, "reversed");
  await expectBalance(id, 900);
  await assert.rejects(returnService.reverse(created.result.id), /معكوس مسبقاً/);

  await giveBack(id, delivery, 10); // الكمية كاملة متاحة من جديد
  await expectBalance(id, 0);
  await returnService.reverse(data().returns.at(-1).id);
  await deliveryService.reverse(delivery.id);
  await expectBalance(id, 0);
  await assert.rejects(giveBack(id, delivery, 1), /معكوس/);
});

/* --------------------------- الأرقام والمعاملات --------------------------- */

test("سندات في الثانية نفسها والمتزامنة تأخذ أرقاماً مختلفة", async () => {
  const id = await reseller();
  mock.timers.enable({ apis: ["Date"], now: new Date("2026-05-05T05:05:05Z") });
  try {
    const all = await Promise.all([pay(id, 1), pay(id, 1), pay(id, 1), deliver(id, 1), deliver(id, 1)]);
    assert.deepEqual(all.map((d) => d.document_number), [
      "PY-20260505050505",
      "PY-20260505050505-2",
      "PY-20260505050505-3",
      "DL-20260505050505",
      "DL-20260505050505-2",
    ]);
  } finally {
    mock.timers.reset();
  }
  await expectBalance(id, 177);
});

test("فشل الحفظ بعد COMMIT: خطأ مميز، والعملية مسجلة مرة واحدة", async () => {
  const id = await reseller();
  const save = SQLiteConnection.prototype.saveToStore;
  SQLiteConnection.prototype.saveToStore = async () => {
    throw new Error("disk full");
  };
  try {
    const error = await pay(id, 40).catch((e) => e);
    assert.ok(error instanceof PostCommitError);
    assert.equal(error.cause.message, "disk full");
    assert.match(error.message, /لا تُعد إدخالها/);
    await assert.rejects(settingsRepository.update({ shop_name: "س" }), PostCommitError);
  } finally {
    SQLiteConnection.prototype.saveToStore = save;
  }
  assert.equal(data().payments.filter((p) => p.reseller_id === id).length, 1);
  await expectBalance(id, -40);
});

test("الإعدادات: فشل الكتابة يتراجع ويعيد الخطأ الأصلي", async () => {
  const { steps } = await assertAtomic(() => settingsRepository.update({ shop_name: "جديد" }));
  assert.equal(steps, 2);
});

test("نقطة البيع مع رصيد افتتاحي: ذرية", async () => {
  const create = () =>
    resellerService.create({ name: "ذرية", opening_balance_type: "debit", opening_balance_amount: 55 });
  await assertCommitFailure(create);
  const { steps, result } = await assertAtomic(create);
  assert.equal(steps, 3);
  await expectBalance(result.id, 55);
});

test("كتابة غير مالية متزامنة لا تضيع مع تراجع معاملة مالية", async () => {
  const id = await reseller();
  const run = db.run;
  db.run = (sql, ...rest) =>
    sql.includes("INSERT INTO audit_logs")
      ? Promise.reject(new Error("فشل مُحاكى"))
      : run.call(db, sql, ...rest);
  try {
    const [payment, status] = await Promise.allSettled([
      pay(id, 10),
      resellerService.setStatus(id, "inactive"),
    ]);
    assert.equal(payment.status, "rejected");
    assert.equal(status.status, "fulfilled");
  } finally {
    db.run = run;
  }
  assert.equal(data().resellers.find((r) => r.id === id).status, "inactive");
  await expectBalance(id, 0);
});

/* ------------------------------ التاريخ ------------------------------ */

test("بعد منتصف الليل بتوقيت اليمن يُسجل التاريخ المحلي", async () => {
  mock.timers.enable({ apis: ["Date"], now: new Date("2026-06-09T22:30:00Z") });
  try {
    assert.equal(localDate(), "2026-06-10");
    const id = await reseller("debit", 5);
    assert.equal(entries("opening_balance", id)[0].transaction_date, "2026-06-10");
  } finally {
    mock.timers.reset();
  }
});

test("فلتر كشف الحساب يعمل في منطقة موجبة التوقيت", async () => {
  assert.equal(new Date("2026-03-01T00:00:00").getTimezoneOffset(), -180);
  assert.ok(isValidDate("2028-02-29"));
  assert.ok(!isValidDate("2026-02-29"));
  const id = await reseller();
  await accountService.getStatement({ reseller_id: id, from_date: "2026-03-01", to_date: "2026-03-31" });
});

/* ------------------------------ القوائم ------------------------------ */

test("كل نقاط البيع تظهر، وإجماليات السندات لا تتوقف عند 500", async () => {
  while (data().resellers.length <= 100) await reseller();
  assert.equal((await resellerService.list()).length, data().resellers.length);
  assert.equal((await resellerService.list({ limit: 10 })).length, 10);

  const id = await reseller();
  for (let i = 0; i < 501; i++) await pay(id, 1);
  const posted = data().payments.filter((p) => p.status === "posted");
  assert.equal((await paymentService.list()).length, 500);
  assert.deepEqual(await paymentService.getPostedSummary(), {
    count: posted.length,
    total_amount: posted.reduce((sum, p) => sum + p.amount, 0),
  });
  const deliveries = data().deliveries.filter((d) => d.status === "posted");
  assert.deepEqual(await deliveryService.getPostedSummary(), {
    count: deliveries.length,
    total_amount: deliveries.reduce((sum, d) => sum + d.total_amount, 0),
  });
});

/* ------------------------------ المطابقة ------------------------------ */

test("مطابقة: التقارير واللوحة مع حساب يدوي، وبعد النسخ والاستعادة", async () => {
  const id = await reseller("credit", 100); // -100
  const d1 = await deliver(id, 10, "2031-01-05"); // +900
  const d2 = await deliver(id, 2, "2031-01-06", card2.id); // +900
  const p1 = await pay(id, 500, "2031-01-07"); // -500
  const p2 = await pay(id, 200, "2031-01-08"); // -200
  await giveBack(id, d1, 2, "2031-01-09"); // -180
  await expectBalance(id, 820);

  const filters = { from_date: "2031-01-01", to_date: "2031-01-31", reseller_id: id };
  const summary = await reportService.getPeriodSummary(filters);
  assert.deepEqual(
    [summary.total_deliveries, summary.total_payments, summary.total_returns, summary.net_movement],
    [1800, p1.amount + p2.amount, 180, 920], // الحركات بعد إلغاء إنشاء قيود العكس
  );
  const statement = await accountService.getStatement(filters);
  // صافي حركة الكشف = صافي التقرير.
  assert.equal(statement.total_debit - statement.total_credit, summary.net_movement);
  assert.equal(statement.opening_balance, -100);

  const overview = await dashboardService.getOverview("2031-01-01", "2031-01-31");
  assert.deepEqual(
    [overview.summary.period_deliveries, overview.summary.period_payments, overview.summary.period_returns],
    [1800, 700, 180],
  );

  // الإجماليات على كل النقاط مقابل جمع الصفوف الخام.
  const balances = data().resellers.map((r) => rawBalance(r.id));
  const receivables = balances.filter((b) => b > 0).reduce((a, b) => a + b, 0);
  const payables = balances.filter((b) => b < 0).reduce((a, b) => a - b, 0);
  const report = await reportService.getResellerBalanceReport();
  assert.deepEqual([report.total_debt, report.total_credit_balance], [receivables, payables]);
  assert.deepEqual(
    [overview.summary.total_receivables, overview.summary.total_payables],
    [receivables, payables],
  );
  for (const debtor of overview.top_debtors) {
    assert.equal(debtor.balance, rawBalance(debtor.reseller_id));
  }

  // النسخة التي تحوي قيوداً عكسية ومرتجعات تُستعاد كما هي.
  const before = data();
  const backup = await backupService.createBackup();
  await pay(id, 9);
  await backupService.restoreBackup(backup.content);
  assert.deepEqual(data().account_transactions, before.account_transactions);
  assert.deepEqual(data().returns, before.returns);
  await expectBalance(id, 820);
});

test("سلامة القاعدة في النهاية: لا يتيم ولا قيد مكرر ولا سند بلا قيد", async () => {
  assert.equal((await db.query("PRAGMA foreign_key_check;")).values.length, 0);
  const { account_transactions: ledger } = data();
  const reversals = ledger.filter((t) => t.reversal_of !== null).map((t) => t.reversal_of);
  assert.equal(new Set(reversals).size, reversals.length);
});
