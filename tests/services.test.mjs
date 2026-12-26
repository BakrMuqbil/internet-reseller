// اختبارات المرحلة الخامسة. تعمل على محاكاة الإضافة فوق node:sqlite (SQLite حقيقي
// باتصال واحد)، وليست Android Native ولا jeep-sqlite.
process.env.TZ = "Asia/Aden";

import assert from "node:assert/strict";
import { test } from "node:test";
import { dump, emptyDb } from "./support/db.mjs";

process.env.DBFILE = emptyDb();

const { getDatabase } = await import("@/lib/database");
const { PostCommitError } = await import("@/lib/database/transaction");
const { resellerService } = await import("@/lib/services/reseller.service");
const { categoryService } = await import("@/lib/services/category.service");
const { deliveryService } = await import("@/lib/services/delivery.service");
const { paymentService } = await import("@/lib/services/payment.service");
const { returnService } = await import("@/lib/services/return.service");
const { accountService } = await import("@/lib/services/account.service");
const { reportService } = await import("@/lib/services/report.service");
const { settingsService } = await import("@/lib/services/settings.service");
const { dashboardRepository } = await import("@/lib/repositories/dashboard/dashboard.repository");
const { backupService } = await import("@/lib/backup/backup.service");

const db = await getDatabase();
const data = () => dump(process.env.DBFILE).data;

const card = await categoryService.create({ name: "فئة 100", wholesale_price: 90 });
const main = await resellerService.create({
  name: "الرئيسية",
  opening_balance_type: "debit",
  opening_balance_amount: 1000,
});
const delivery = await deliveryService.createAndPost({
  reseller_id: main.id,
  document_date: "2026-03-05",
  items: [{ category_id: card.id, quantity: 10 }],
});

const tick = () => new Promise((resolve) => setImmediate(resolve));

/** يوقف عملية كتابة عند أول جملة تطابق pattern، ثم يقرأ أثناءها ويُكملها أو يُفشلها. */
async function readDuringWrite(write, pattern, read, { fail = false } = {}) {
  const run = db.run;
  let reached, release;
  const atGate = new Promise((resolve) => (reached = resolve));
  const gate = new Promise((resolve) => (release = resolve));
  let held = false;

  db.run = async (sql, ...rest) => {
    if (!held && sql.includes(pattern)) {
      held = true;
      reached();
      await gate;
      if (fail) throw new Error("فشل مُحاكى");
    }
    return run.call(db, sql, ...rest);
  };

  try {
    const writing = write().then(
      () => "ok",
      (error) => error.message,
    );
    await Promise.race([atGate, writing.then((r) => { throw new Error("لم تبلغ الكتابة نقطة التوقف: " + r); })]);
    const reading = read();
    for (let i = 0; i < 10; i++) await tick(); // فرصة للقراءة لتنفذ قبل COMMIT
    release();
    return { seen: await reading, outcome: await writing };
  } finally {
    db.run = run;
  }
}

const pay = (amount) =>
  paymentService.createAndPost({ reseller_id: main.id, amount, payment_date: "2026-03-10" });

const balanceOf = async (id) =>
  (await accountService.listBalances()).find((row) => row.reseller_id === id).balance;

const filters = { from_date: "2026-03-01", to_date: "2026-03-31" };

const READERS = {
  listBalances: () => balanceOf(main.id),
  getStatement: async () =>
    (await accountService.getStatement({ reseller_id: main.id })).closing_balance,
  paymentList: async () => (await paymentService.list()).length,
  paymentSummary: () => paymentService.getPostedSummary(),
  periodSummary: () => reportService.getPeriodSummary(filters),
  paymentReport: () => reportService.getPaymentReport(filters),
  balanceReport: () => reportService.getResellerBalanceReport(),
  dashboard: () => dashboardRepository.getOverview("2026-03-01", "2026-03-31"),
};

for (const [name, read] of Object.entries(READERS)) {
  test(`لا تُقرأ بيانات غير معتمدة أثناء معاملة تتراجع: ${name}`, async () => {
    const before = await read();
    const { seen, outcome } = await readDuringWrite(
      () => pay(300),
      "INSERT INTO audit_logs",
      read,
      { fail: true },
    );
    assert.match(outcome, /فشل مُحاكى/);
    assert.deepEqual(seen, before);
  });
}

test("القراءة المطلوبة أثناء معاملة ناجحة ترى العملية كاملة", async () => {
  const before = data().deliveries.length;
  const { seen, outcome } = await readDuringWrite(
    () =>
      deliveryService.createAndPost({
        reseller_id: main.id,
        document_date: "2026-03-06",
        items: [{ category_id: card.id, quantity: 1 }],
      }),
    "INSERT INTO delivery_items", // السند موجود وبنوده وقيده لم تُكتب بعد
    async () => {
      const list = await deliveryService.list();
      const latest = await deliveryService.getById(list[0].id);
      return { count: list.length, items: latest.items.length };
    },
  );
  assert.equal(outcome, "ok");
  assert.deepEqual(seen, { count: before + 1, items: 1 });
});

test("لا تُقرأ استعادة نصف منفذة", async () => {
  const backup = await backupService.createBackup();
  const expected = (await resellerService.list()).length;
  const { seen, outcome } = await readDuringWrite(
    () => backupService.restoreBackup(backup.content),
    'INSERT INTO "resellers"', // حُذفت كل البيانات ولم تُدرج بعد
    async () => (await resellerService.list()).length,
  );
  assert.equal(outcome, "ok");
  assert.equal(seen, expected);
});

test("فشل القراءة لا يوقف طابور العمليات", async () => {
  const query = db.query;
  db.query = () => Promise.reject(new Error("فشل قراءة"));
  try {
    await assert.rejects(accountService.listBalances(), /فشل قراءة/);
  } finally {
    db.query = query;
  }
  await assert.doesNotReject(accountService.listBalances());
});

/** يفشل أول قراءة تلي COMMIT. */
async function failReadAfterCommit(operation) {
  const { query, commitTransaction } = db;
  let committed = false;
  db.commitTransaction = async () => {
    await commitTransaction.call(db);
    committed = true;
  };
  db.query = (...args) =>
    committed ? Promise.reject(new Error("فشل قراءة")) : query.apply(db, args);
  try {
    return await operation().catch((error) => error);
  } finally {
    Object.assign(db, { query, commitTransaction });
  }
}

test("فشل القراءة بعد COMMIT يُرفع كـ PostCommitError في كل عمليات الكتابة", async () => {
  const operations = {
    resellerUpdate: () => resellerService.update(main.id, { name: "الرئيسية" }),
    resellerStatus: () => resellerService.setStatus(main.id, "active"),
    categoryUpdate: () =>
      categoryService.update(card.id, { name: "فئة 100", wholesale_price: 90 }),
    categoryStatus: () => categoryService.setStatus(card.id, "active"),
    settings: () => settingsService.updateSettings({ shop_name: "المتجر" }),
    resellerCreate: () => resellerService.create({ name: "بعد الحفظ" }),
    deliveryCreate: () =>
      deliveryService.createAndPost({
        reseller_id: main.id,
        document_date: "2028-01-01",
        items: [{ category_id: card.id, quantity: 2 }],
      }),
    paymentCreate: () => pay(5),
    returnCreate: () =>
      returnService.createAndPost({
        reseller_id: main.id,
        return_date: "2028-01-02",
        items: [{ delivery_item_id: delivery.items[0].id, quantity: 1 }],
      }),
  };
  const lastId = (table) => data()[table].at(-1).id;
  const wrong = [];
  for (const [name, operation] of Object.entries(operations)) {
    // فحص وجود السجل يسبق المعاملة، فلا يتأثر بالمحاكاة.
    const error = await failReadAfterCommit(operation);
    if (!(error instanceof PostCommitError)) wrong.push(name);
  }
  assert.deepEqual(wrong, []);
});

test("البحث يعامل % و _ و \\ كنص حرفي", async () => {
  await resellerService.create({ name: "خصم 50% دائم" });
  await categoryService.create({ name: "a_b\\c", wholesale_price: 5 });
  const names = async (service, search) =>
    (await service.list({ search })).map((row) => row.name);

  assert.deepEqual(await names(resellerService, "%"), ["خصم 50% دائم"]);
  assert.deepEqual(await names(resellerService, "_"), []);
  assert.deepEqual(await names(categoryService, "_"), ["a_b\\c"]);
  assert.deepEqual(await names(categoryService, "\\"), ["a_b\\c"]);
  assert.deepEqual(await names(resellerService, "50"), ["خصم 50% دائم"]);
});

test("قائمة الفئات دون limit تعيد كل الفئات", async () => {
  for (let i = 0; i < 101; i++) {
    await categoryService.create({ name: `إضافية ${i}`, wholesale_price: 1 });
  }
  assert.equal((await categoryService.list()).length, data().card_categories.length);
  assert.equal((await categoryService.list({ limit: 10 })).length, 10);
});

test("ملخص الفترة يطابق مجموع صفوف التقارير التفصيلية", async () => {
  await pay(250);
  await returnService.createAndPost({
    reseller_id: main.id,
    return_date: "2026-03-12",
    items: [{ delivery_item_id: delivery.items[0].id, quantity: 2 }],
  });
  for (const extra of [{}, { reseller_id: main.id }, { from_date: "2027-01-01", to_date: "2027-01-31" }]) {
    const f = { ...filters, ...extra };
    const [summary, deliveries, payments] = await Promise.all([
      reportService.getPeriodSummary(f),
      reportService.getDeliveryReport(f),
      reportService.getPaymentReport(f),
    ]);
    assert.equal(summary.total_deliveries, deliveries.total_amount);
    assert.equal(summary.deliveries_count, deliveries.total_count);
    assert.equal(summary.total_payments, payments.total_amount);
    assert.equal(summary.payments_count, payments.total_count);
    // المرتجعات تُقارن بصفوف خام مستقلة (لا يوجد تقرير تفصيلي لها).
    const returns = data().returns.filter(
      (row) =>
        row.status !== "draft" &&
        row.return_date >= f.from_date &&
        row.return_date <= f.to_date &&
        (!f.reseller_id || row.reseller_id === f.reseller_id),
    );
    assert.equal(summary.returns_count, returns.length);
    assert.equal(summary.total_returns, returns.reduce((sum, row) => sum + row.total_amount, 0));
    assert.equal(
      summary.net_movement,
      summary.total_deliveries - summary.reversed_deliveries -
        (summary.total_payments - summary.reversed_payments) -
        (summary.total_returns - summary.reversed_returns),
    );
  }
});

test("لوحة التحكم ترفض تاريخاً غير صالح", async () => {
  const { dashboardService } = await import("@/lib/services/dashboard.service");
  await assert.rejects(dashboardService.getOverview("2026-02-30", "2026-03-01"), /غير صحيح/);
  await assert.rejects(dashboardService.getOverview("", "2026-03-01"), /يجب تحديد/);
  await assert.doesNotReject(dashboardService.getOverview("2026-03-01", "2026-03-31"));
});

test("قوائم التسليم والتحصيل تدعم البحث والتحميل على دفعات دون فقد السجلات", async () => {
  await pay(11);
  await pay(12);
  await deliveryService.createAndPost({
    reseller_id: main.id,
    document_date: "2026-03-20",
    items: [{ category_id: card.id, quantity: 1 }],
  });
  await deliveryService.createAndPost({
    reseller_id: main.id,
    document_date: "2026-03-21",
    items: [{ category_id: card.id, quantity: 2 }],
  });

  const paymentPage1 = await paymentService.list({ limit: 1, offset: 0 });
  const paymentPage2 = await paymentService.list({ limit: 1, offset: 1 });
  assert.equal(paymentPage1.length, 1);
  assert.equal(paymentPage2.length, 1);
  assert.notEqual(paymentPage1[0].id, paymentPage2[0].id);
  assert.equal(await paymentService.getCount(), data().payments.length);
  assert.equal((await paymentService.list({ search: paymentPage1[0].document_number })).length, 1);

  const deliveryPage1 = await deliveryService.list({ limit: 1, offset: 0 });
  const deliveryPage2 = await deliveryService.list({ limit: 1, offset: 1 });
  assert.equal(deliveryPage1.length, 1);
  assert.equal(deliveryPage2.length, 1);
  assert.notEqual(deliveryPage1[0].id, deliveryPage2[0].id);
  assert.equal(await deliveryService.getCount(), data().deliveries.length);
  assert.equal((await deliveryService.list({ search: deliveryPage1[0].document_number })).length, 1);
});
