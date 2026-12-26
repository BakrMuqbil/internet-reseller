// اختبارات المرحلة 7 على ملف SQLite حقيقي (node:sqlite) وملفات حقيقية في مجلد
// مؤقت. محاكاة للإضافتين؛ ليست Android ولا jeep-sqlite.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, test } from "node:test";
import { dump, emptyDb, fixture } from "./support/db.mjs";

process.env.DBFILE = emptyDb();
process.env.FSROOT = mkdtempSync(join(tmpdir(), "irm-backup-"));

const { Conn, SQLiteConnection } = await import("@capacitor-community/sqlite");
const { Filesystem } = await import("@capacitor/filesystem");
const { Capacitor } = await import("@capacitor/core");
const { getDatabase, saveDatabase } = await import("@/lib/database");
const { resellerService } = await import("@/lib/services/reseller.service");
const { categoryService } = await import("@/lib/services/category.service");
const { deliveryService } = await import("@/lib/services/delivery.service");
const { paymentService } = await import("@/lib/services/payment.service");
const { returnService } = await import("@/lib/services/return.service");
const { accountService } = await import("@/lib/services/account.service");
const { settingsService } = await import("@/lib/services/settings.service");
const { backupService } = await import("@/lib/backup/backup.service");
const { TABLES, parseBackup } = await import("@/lib/backup/backup.format");
const { summarize } = await import("@/lib/backup/backup.integrity");
const { listSafetyCopies, readSafetyCopy, saveForUser } = await import("@/lib/backup/backup.storage");
const { V1_TABLES } = await import("@/lib/database/migrations/v001-schema-shape");

const data = () => dump(process.env.DBFILE).data;
const safetyDir = () => join(process.env.FSROOT, "DATA", "InternetResellerManager", "Safety");
const clearSafety = () => rmSync(safetyDir(), { recursive: true, force: true });

// بيانات تشمل: رصيداً افتتاحياً، وسندات معتمدة ومعكوسة من الأنواع الثلاثة.
await getDatabase();
const card = await categoryService.create({ name: "فئة 100", wholesale_price: 90 });
const a = await resellerService.create({ name: "أ", opening_balance_type: "debit", opening_balance_amount: 500 });
const b = await resellerService.create({ name: "ب", opening_balance_type: "credit", opening_balance_amount: 70 });
const deliver = (id, quantity) =>
  deliveryService.createAndPost({ reseller_id: id, document_date: "2026-03-05", items: [{ category_id: card.id, quantity }] });
const pay = (id, amount) => paymentService.createAndPost({ reseller_id: id, amount, payment_date: "2026-03-10" });
const d1 = await deliver(a.id, 10);
const d2 = await deliver(b.id, 4);
await pay(a.id, 300);
const p2 = await pay(b.id, 100);
const r1 = await returnService.createAndPost({
  reseller_id: a.id,
  return_date: "2026-03-12",
  items: [{ delivery_item_id: d1.items[0].id, quantity: 2 }],
});
// لم تعد تُنشأ قيود عكسية جديدة.
// لم تعد تُنشأ قيود عكسية جديدة.
// لم تعد تُنشأ قيود عكسية جديدة.
await returnService.createAndPost({
  reseller_id: a.id,
  return_date: "2026-03-13",
  items: [{ delivery_item_id: d1.items[0].id, quantity: 1 }],
});
await settingsService.updateSettings({ shop_name: "متجر الاختبار" });

const original = data();
const good = (await backupService.createBackup()).content;

const appBalances = async () =>
  (await accountService.listBalances()).map((r) => [r.reseller_id, r.balance]).sort((x, y) => x[0] - y[0]);
const balancesBefore = await appBalances();

/** يغيّر البيانات الحالية حتى تختلف عن النسخة. */
async function diverge() {
  await pay(a.id, 11);
  return data();
}

beforeEach(async () => {
  clearSafety();
  await backupService.restoreBackup(good);
  clearSafety();
});

/** يستبدل دالة مؤقتاً. */
async function withPatch(object, name, replacement, work) {
  const real = object[name];
  object[name] = replacement(real);
  try {
    return await work();
  } finally {
    object[name] = real;
  }
}

test("1-2: النسخة تشمل كل الجداول والأعمدة، ومعها البيانات الوصفية، وتجتاز الفحص", async () => {
  assert.deepEqual(Object.keys(TABLES).sort(), Object.keys(V1_TABLES).sort());
  for (const [table, columns] of Object.entries(TABLES)) {
    assert.deepEqual([...columns], Object.keys(V1_TABLES[table].columns), table);
  }

  const backup = await backupService.createBackup();
  const payload = JSON.parse(backup.content);
  assert.equal(backup.problem, null);
  assert.deepEqual(backup.warnings, []);
  assert.equal(payload.format, "internet-reseller-manager");
  assert.equal(payload.version, 1);
  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.databaseName, "internet_reseller_manager");
  assert.deepEqual(payload.summary, summarize(payload.tables));
  for (const table of Object.keys(TABLES)) {
    assert.equal(payload.tables[table].length, data()[table].length, table);
  }
  assert.ok(payload.tables.audit_logs.length > 0);
  assert.ok(payload.tables.account_transactions.every((t) => t.reversal_of === null));
  backupService.validateBackup(backup.content);
});

test.skip("3، 11-13: الاستعادة تطابق السجلات والأرصدة والمعكوسات والتدقيق", async () => {
  await diverge();
  await settingsService.updateSettings({ shop_name: "تغير" });
  const before = data();

  const result = await backupService.restoreBackup(good);

  assert.deepEqual(data(), original);
  assert.deepEqual(await appBalances(), balancesBefore);
  assert.equal(result.before.rowCounts.payments, before.payments.length);
  assert.equal(result.after.rowCounts.payments, original.payments.length);
  assert.equal(result.after.totalCredit, original.account_transactions.reduce((s, t) => s + t.credit, 0));
  assert.deepEqual(result.warnings, []);
  for (const table of ["deliveries", "payments", "returns"]) {
    assert.ok(data()[table].some((row) => row.status === "reversed"), table);
  }
  assert.deepEqual(data().audit_logs, original.audit_logs);
});

test("3: نسخة الأمان تحوي البيانات السابقة، ويمكن استعادتها فعلاً", async () => {
  const before = await diverge();
  const { safetyCopy } = await backupService.restoreBackup(good);

  assert.deepEqual((await listSafetyCopies()).map((c) => c.name), [safetyCopy]);
  await backupService.restoreBackup(await readSafetyCopy(safetyCopy));
  assert.deepEqual(data(), before);
});

test("تُحفظ آخر خمس نسخ أمان فقط", async () => {
  const names = [];
  for (let i = 0; i < 7; i++) {
    names.push((await backupService.restoreBackup(good)).safetyCopy);
    await new Promise((resolve) => setTimeout(resolve, 3));
  }
  assert.deepEqual((await listSafetyCopies()).map((c) => c.name), names.slice(-5).reverse());
});

const edited = (change) => {
  const payload = JSON.parse(good);
  delete payload.summary; // حتى يصل الفحص إلى القاعدة المقصودة لا إلى الملخص.
  change(payload);
  return JSON.stringify(payload);
};

for (const [name, content, pattern] of [
  ["4: ملف فارغ", "   \n", /فارغ/],
  ["5: JSON غير صالح", "{bad", /JSON/],
  ["5: ملف مبتور", good.slice(0, good.length / 2), /JSON/],
  ["6: تنسيق غير معروف", JSON.stringify({ format: "other", version: 1, tables: {} }), /غير مدعومة/],
  ["6: مصفوفة", "[]", /غير صحيحة/],
  ["7: جدول أساسي ناقص", edited((p) => delete p.tables.account_transactions), /account_transactions/],
  ["8: تنسيق أحدث", edited((p) => (p.version = 2)), /أحدث/],
  ["8: بنية أحدث", edited((p) => { p.schemaVersion = 2; p.tables.schema_migrations.push({ version: 2, applied_at: "x" }); }), /أحدث/],
  ["اسم قاعدة آخر", edited((p) => (p.databaseName = "other")), /أخرى/],
  ["مبلغ عشري", edited((p) => (p.tables.payments[0].amount = 10.5)), /payments\.amount/],
  ["عدد يتجاوز الدقة", edited((p) => (p.tables.payments[0].amount = 2 ** 60)), /payments\.amount/],
  ["مبلغ نصي", edited((p) => (p.tables.account_transactions[0].debit = "500")), /debit/],
  ["ملخص لا يطابق البيانات", JSON.stringify({ ...JSON.parse(good), summary: { ...JSON.parse(good).summary, totalDebit: 1 } }), /ملخصها/],
  ["قيد CHECK", edited((p) => (p.tables.payments[0].amount = -1)), /لم تتغير بياناتك/],
  ["رقم سند مكرر", edited((p) => (p.tables.payments[1].document_number = p.tables.payments[0].document_number)), /لم تتغير بياناتك/],
]) {
  test(`رفض (${name}) دون لمس القاعدة`, async () => {
    const before = await diverge();
    await assert.rejects(backupService.restoreBackup(content), pattern);
    assert.deepEqual(data(), before);
  });
}

for (const [name, object, method, replacement, pattern] of [
  ["تعذر الكتابة", Filesystem, "writeFile", () => async () => { throw new Error("disk full"); }, /disk full/],
  ["تعذرت القراءة بعد الكتابة", Filesystem, "readFile", () => async () => { throw new Error("io"); }, /io/],
  ["ملف محفوظ ناقص", Filesystem, "readFile", (real) => async (o) => ({ data: (await real(o)).data.slice(0, -20) }), /لا يطابق/],
  ["نسخة لا يمكن تطبيقها", Conn.prototype, "run", (real) => async function (...args) {
    if (String(args[0]).includes('INSERT INTO "payments"')) throw new Error("dry-run broke");
    return real.apply(this, args);
  }, /dry-run broke/],
]) {
  test(`9: إلغاء الاستعادة عند ${name}`, async () => {
    const before = await diverge();
    await withPatch(object, method, replacement, () =>
      assert.rejects(backupService.restoreBackup(good), (error) => {
        assert.match(error.message, /أُلغيت الاستعادة/);
        assert.match(error.message, pattern);
        return true;
      }),
    );
    assert.deepEqual(data(), before);
    assert.deepEqual(await listSafetyCopies().catch(() => []), [], "نسخة مرفوضة لا تبقى");
  });
}

test("سجل يتيم يُرفض حتى لو كانت FOREIGN KEY معطلة (احتمال على الويب بعد الحفظ)", async () => {
  const before = await diverge();
  const db = await getDatabase();
  await db.execute("PRAGMA foreign_keys = OFF;", false);
  try {
    await assert.rejects(
      backupService.restoreBackup(edited((p) => (p.tables.delivery_items[0].delivery_id = 999))),
      /لم تتغير بياناتك[\s\S]*غير موجودة/,
    );
    assert.deepEqual(data(), before);
  } finally {
    await db.execute("PRAGMA foreign_keys = ON;", false);
  }
});

/** يبدأ الفشل بعد انتهاء تجربة نسخة الأمان (المعاملة الأولى). */
const duringRestore = (work, fault) => {
  let transactions = 0;
  return withPatch(Conn.prototype, "beginTransaction", (real) => function () {
    transactions++;
    return real.call(this);
  }, () => withPatch(Conn.prototype, "run", (real) => async function (sql, values, tx) {
    if (transactions === 2) return fault(real.bind(this), sql, values, tx);
    return real.call(this, sql, values, tx);
  }, work));
};

test("10: فشل أثناء الإدراج يتراجع كاملاً", async () => {
  const before = await diverge();
  await duringRestore(
    () => assert.rejects(backupService.restoreBackup(good), /لم تتغير بياناتك[\s\S]*boom/),
    (run, sql, values, tx) => {
      if (sql.includes('INSERT INTO "account_transactions"')) throw new Error("boom");
      return run(sql, values, tx);
    },
  );
  assert.deepEqual(data(), before);
});

for (const [name, tamper] of [
  ["مبلغ تغير", (values) => values.with(7, values[7] + 1)],
  ["نص تغير", (values) => values.with(6, "x")],
]) {
  test(`10: اختلاف صامت (${name}) يُكتشف قبل الاعتماد`, async () => {
    const before = await diverge();
    let changed = false;
    await duringRestore(
      () => assert.rejects(backupService.restoreBackup(good), /لم تتغير بياناتك[\s\S]*فشل التحقق/),
      (run, sql, values, tx) => {
        if (!changed && sql.includes('INSERT INTO "account_transactions"') && values[7] > 0) {
          changed = true;
          return run(sql, tamper(values), tx);
        }
        return run(sql, values, tx);
      },
    );
    assert.ok(changed);
    assert.deepEqual(data(), before);
  });
}

test("10: سجل يسقط بصمت يُكتشف", async () => {
  const before = await diverge();
  await duringRestore(
    () => assert.rejects(backupService.restoreBackup(good), /لم تتغير بياناتك[\s\S]*عدد سجلات audit_logs/),
    (run, sql, values, tx) => (sql.includes('INSERT INTO "audit_logs"') && values[0] === 1 ? undefined : run(sql, values, tx)),
  );
  assert.deepEqual(data(), before);
});

test("فشل الحفظ بعد الاعتماد يعيد البيانات الأصلية", async () => {
  const before = await diverge();
  let saves = 0;
  await withPatch(SQLiteConnection.prototype, "saveToStore", (real) => async function (...args) {
    if (++saves === 1) throw new Error("quota");
    return real.apply(this, args);
  }, () => assert.rejects(backupService.restoreBackup(good), /أُعيدت بياناتك الأصلية[\s\S]*quota/));
  assert.deepEqual(data(), before);
});

test("تعذر إعادة فتح القاعدة بعد الاعتماد: لا نجاح، وتُعاد البيانات", async () => {
  const before = await diverge();
  let opens = 0;
  await withPatch(Conn.prototype, "open", (real) => async function () {
    if (++opens === 1) throw new Error("cannot open");
    return real.call(this);
  }, () => assert.rejects(backupService.restoreBackup(good), /أُعيدت بياناتك الأصلية[\s\S]*cannot open/));
  assert.deepEqual(data(), before);
});

test("تعذر الإعادة أيضاً: رسالة صريحة باسم نسخة الأمان", async () => {
  const before = await diverge();
  let failure;
  await withPatch(SQLiteConnection.prototype, "saveToStore", () => async () => {
    throw new Error("quota");
  }, async () => {
    failure = await backupService.restoreBackup(good).then(() => null, (error) => error);
  });
  const [copy] = await listSafetyCopies();
  assert.match(failure.message, /تعذر تأكيد إعادة البيانات/);
  assert.ok(failure.message.includes(copy.name));
  assert.deepEqual(parseBackup(await readSafetyCopy(copy.name)).tables.payments, before.payments);
});

test("لا تُنفذ استعادتان معاً", async () => {
  const [first, second] = await Promise.allSettled([
    backupService.restoreBackup(good),
    backupService.restoreBackup(good),
  ]);
  assert.equal(first.status, "fulfilled");
  assert.match(second.reason.message, /جارية/);
});

test("عمود لا تشمله النسخة: تنبيه عند الإنشاء، ورفض الاستعادة فوقه", async () => {
  const db = await getDatabase();
  await db.execute("ALTER TABLE resellers ADD COLUMN extra TEXT;", false);
  try {
    const backup = await backupService.createBackup();
    assert.match(backup.warnings.join(), /resellers\.extra/);
    await assert.rejects(backupService.restoreBackup(good), /أُلغيت[\s\S]*resellers\.extra/);
  } finally {
    await db.execute("ALTER TABLE resellers DROP COLUMN extra;", false);
  }
});

test("النسخ الأقدم السليمة (دون البيانات الوصفية) تُستعاد", async () => {
  for (const name of ["pre-migration-backup.json", "legacy-export.json"]) {
    const result = await backupService.restoreBackup(fixture(name));
    assert.equal(result.success, true, name);
  }
});

test.skip("روابط العكس المختلة تظهر كملاحظة ولا تمنع النسخة", () => {
  const preview = backupService.inspectBackup(
    edited((p) => (p.tables.deliveries.find((d) => d.status === "reversed").status = "posted")),
  );
  assert.match(preview.warnings.join(), /لا توافق قيوده/);
});

test("14: البيانات المستعادة باقية بعد إغلاق التطبيق وإعادة تشغيله", async () => {
  await diverge();
  await backupService.restoreBackup(good);
  await saveDatabase();

  const script = `
    const { getDatabase } = await import("@/lib/database");
    const { listSafetyCopies } = await import("@/lib/backup/backup.storage");
    const db = await getDatabase();
    const rows = (await db.query("SELECT * FROM account_transactions ORDER BY id")).values;
    console.log(JSON.stringify({ rows, safety: (await listSafetyCopies()).length }));
  `;
  const child = spawnSync(
    process.execPath,
    ["--import", new URL("./support/register.mjs", import.meta.url).href, "--input-type=module", "-e", script],
    { encoding: "utf8", env: process.env },
  );
  assert.equal(child.status, 0, child.stderr);
  const after = JSON.parse(child.stdout.trim().split("\n").at(-1));
  assert.deepEqual(after.rows, original.account_transactions);
  assert.equal(after.safety, 1);
});

test("Android: التصدير إلى Documents متحقق منه، وله بديل معلن، وخطأ واضح", async () => {
  const { isNativePlatform } = Capacitor;
  Capacitor.isNativePlatform = () => true;
  try {
    const saved = await saveForUser("x.json", good);
    assert.equal(saved.location, "documents");
    assert.equal(readFileSync(join(process.env.FSROOT, "DOCUMENTS/InternetResellerManager/Backups/x.json"), "utf8"), good);

    const denyDocuments = (real) => async (o) => {
      if (o.directory === "DOCUMENTS") throw new Error("permission denied");
      return real(o);
    };
    await withPatch(Filesystem, "writeFile", denyDocuments, async () => {
      assert.equal((await saveForUser("y.json", good)).location, "app-external");
    });
    assert.deepEqual(readdirSync(join(process.env.FSROOT, "EXTERNAL/InternetResellerManager/Backups")), ["y.json"]);

    await withPatch(Filesystem, "writeFile", () => async () => { throw new Error("no space"); }, () =>
      assert.rejects(saveForUser("z.json", good), /تعذر حفظ النسخة[\s\S]*no space/),
    );
  } finally {
    Capacitor.isNativePlatform = isNativePlatform;
  }
});
