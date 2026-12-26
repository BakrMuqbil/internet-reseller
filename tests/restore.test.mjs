import assert from "node:assert/strict";
import { test } from "node:test";
import { dump, fixture, v1Db } from "./support/db.mjs";

process.env.DBFILE = v1Db();
const { getDatabase, importDatabaseBackup } = await import("@/lib/database");
const { backupService } = await import("@/lib/backup/backup.service");
const { upgradeBackupTables } = await import("@/lib/backup/backup.schema");
const data = () => dump(process.env.DBFILE).data;

async function damage() {
  const db = await getDatabase();
  await db.run("UPDATE resellers SET name='changed'");
  await db.run("DELETE FROM settings");
  await db.run("DELETE FROM audit_logs");
}

test("استيراد نسخة BackupService السابقة (دون schemaVersion)", async () => {
  const source = JSON.parse(fixture("pre-migration-backup.json"));
  assert.equal(source.schemaVersion, undefined);
  await damage();
  await backupService.restoreBackup(JSON.stringify(source));
  for (const [table, rows] of Object.entries(source.tables)) {
    if (table !== "schema_migrations") assert.deepEqual(data()[table], rows, table);
  }
});

test("استيراد صيغة exportToJson القديمة مع settings و audit_logs", async () => {
  const source = fixture("legacy-export.json");
  await damage();
  await importDatabaseBackup(source);
  for (const table of JSON.parse(source).tables) {
    if (table.name === "schema_migrations") continue;
    const columns = table.schema.map((c) => c.column).filter((c) => c && c !== "CHECK");
    const restored = data()[table.name].map((row) => columns.map((c) => row[c]));
    assert.deepEqual(restored, table.values ?? [], table.name);
  }
  assert.equal(data().settings[0].value, "متجر, (تجريبي)");
  assert.equal(data().audit_logs.length > 0, true);
});

test("تصدير واستيراد الصيغة الجديدة", async () => {
  const before = data();
  const { content } = await backupService.createBackup();
  assert.equal(JSON.parse(content).schemaVersion, 1);
  await damage();
  await backupService.restoreBackup(content);
  assert.deepEqual(data(), before);
});

const native = () => JSON.parse(fixture("pre-migration-backup.json"));
const legacy = () => JSON.parse(fixture("legacy-export.json"));
const table = (p, name) => p.tables.find((t) => t.name === name);

const rejected = [
  ["إصدار بنية أحدث", native, (p) => { p.schemaVersion = 2; p.tables.schema_migrations.push({ version: 2, applied_at: "x" }); }, /أحدث/],
  ["schemaVersion يخالف السجل", native, (p) => { p.schemaVersion = 2; }, /متعارضة/],
  ["دون أي دليل على الإصدار", native, (p) => { p.tables.schema_migrations = []; }, /تعذر تحديد/],
  ["عمود مجهول", native, (p) => { p.tables.resellers[0].extra = 1; }, /غير معروفة/],
  ["جدول مجهول", native, (p) => { p.tables.other = []; }, /غير معروفة/],
  ["جدول ناقص", native, (p) => { delete p.tables.settings; }, /settings/],
  ["عمود ناقص", native, (p) => { delete p.tables.payments[0].amount; }, /ناقصة/],
  ["نوع قيمة خاطئ", native, (p) => { p.tables.payments[0].amount = "abc"; }, /قيمة غير صالحة/],
  ["NULL في عمود إلزامي", native, (p) => { p.tables.resellers[0].name = null; }, /قيمة غير صالحة/],
  ["سجل يتيم", native, (p) => { p.tables.delivery_items[0].delivery_id = 999; }, /فشلت استعادة/],
  ["قديمة: partial", legacy, (p) => { p.mode = "partial"; }, /full/],
  ["قديمة: مشفرة", legacy, (p) => { p.encrypted = true; }, /المشفرة/],
  ["قديمة: قاعدة أخرى", legacy, (p) => { p.database = "x"; }, /أخرى/],
  ["قديمة: صف ناقص", legacy, (p) => { table(p, "resellers").values[0].pop(); }, /غير مكتمل/],
  ["قديمة: جدول audit_logs ناقص", legacy, (p) => { p.tables = p.tables.filter((t) => t.name !== "audit_logs"); }, /audit_logs/],
  ["قديمة: إصدار أحدث", legacy, (p) => { table(p, "schema_migrations").values.push([2, "x"]); }, /أحدث/],
];

for (const [name, source, mutate, pattern] of rejected) {
  test(`رفض نسخة (${name}) دون تغيير القاعدة`, async () => {
    const before = data();
    const payload = source();
    mutate(payload);
    await assert.rejects(backupService.restoreBackup(JSON.stringify(payload)), pattern);
    assert.deepEqual(data(), before);
  });
}

test("سياسة النسخ الأقدم: تحتاج محولا لكل خطوة", () => {
  const tables = { a: [] };
  assert.throws(() => upgradeBackupTables(tables, 1, 2, {}), /غير مدعوم/);
  assert.deepEqual(upgradeBackupTables(tables, 1, 2, { 1: (t) => ({ ...t, b: [] }) }), { a: [], b: [] });
});
