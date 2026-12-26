import assert from "node:assert/strict";
import { test } from "node:test";
import { dump, emptyDb, exec, v1Db } from "./support/db.mjs";

const { Conn } = await import("@capacitor-community/sqlite");
const { runMigrations } = await import("@/lib/database/migrations/migrator");
const { MIGRATIONS } = await import("@/lib/database/migrations");
const { readTableShape, readIndexShape } = await import("@/lib/database/migrations/schema-shape");
const { V1_TABLES, V1_INDEXES } = await import("@/lib/database/migrations/v001-schema-shape");

async function migrate(file, migrations = MIGRATIONS, patch = () => {}) {
  const db = new Conn(file);
  await db.open();
  patch(db);
  try {
    await runMigrations(db, migrations);
  } finally {
    db.close();
  }
}

async function rejectsUnchanged(file, pattern) {
  const before = dump(file);
  await assert.rejects(migrate(file), pattern);
  assert.deepEqual(dump(file), before);
}

async function assertCanonicalShape(file) {
  const db = new Conn(file);
  await db.open();
  for (const [name, shape] of Object.entries(V1_TABLES)) {
    assert.deepEqual(await readTableShape(db, name), shape, name);
  }
  for (const [name, shape] of Object.entries(V1_INDEXES)) {
    assert.deepEqual(await readIndexShape(db, name), shape, name);
  }
  db.close();
}

test("قاعدة جديدة: الشكل مطابق للكود السابق والإصدار مسجل", async () => {
  const file = emptyDb();
  await migrate(file);
  await assertCanonicalShape(file);
  await assertCanonicalShape(v1Db());
  assert.equal(dump(file).data.schema_migrations.length, 1);
});

test("قاعدة الإصدار 1 الحالية: لا تغيير إطلاقا", async () => {
  const file = v1Db();
  const before = dump(file);
  await migrate(file);
  assert.deepEqual(dump(file), before);
});

test("نص SQL مسطح في سطر واحد (كما تفعل إضافة Android) مقبول", async () => {
  const file = v1Db((sql) => sql.replace(/\n\s+/g, " "));
  const before = dump(file);
  await migrate(file);
  assert.deepEqual(dump(file), before);
});

for (const [name, sql] of [
  ["قاعدة قديمة بدون schema_migrations", "DROP TABLE schema_migrations"],
  ["سجل schema_migrations فارغ", "DELETE FROM schema_migrations"],
]) {
  test(`${name}: يسجل الإصدار وتبقى البيانات`, async () => {
    const file = v1Db();
    const { schema_migrations: _ignored, ...original } = dump(file).data;
    void _ignored;
    exec(file, sql);
    await migrate(file);
    const { schema_migrations, ...rest } = dump(file).data;
    assert.deepEqual(rest, original);
    assert.equal(rest.settings.length, 1);
    assert.equal(rest.audit_logs.length > 0, true);
    assert.equal(schema_migrations.length, 1);
  });
}

test("migration لا تنفذ مرتين", async () => {
  const file = v1Db();
  const next = { version: 2, name: "add", statements: ["ALTER TABLE resellers ADD COLUMN x TEXT;"] };
  await migrate(file, [...MIGRATIONS, next]);
  const after = dump(file);
  await migrate(file, [...MIGRATIONS, next]);
  assert.deepEqual(dump(file), after);
});

test("فشل migration: Rollback كامل ثم نجاح إعادة المحاولة", async () => {
  const file = v1Db();
  const statements = ["ALTER TABLE resellers ADD COLUMN x TEXT;", "UPDATE resellers SET x='1';"];
  const before = dump(file);
  await assert.rejects(
    migrate(file, [...MIGRATIONS, { version: 2, name: "bad", statements: [...statements, "BROKEN"] }]),
    /2 \(bad\)/,
  );
  assert.deepEqual(dump(file), before);
  await migrate(file, [...MIGRATIONS, { version: 2, name: "good", statements }]);
  assert.equal(dump(file).data.schema_migrations.length, 2);
});

// سلوك COMMIT الفاشل يختلف: Android ينهي المعاملة، و Web يبقيها نشطة.
for (const [platform, endsTransaction] of [["Android", true], ["Web", false]]) {
  test(`فشل COMMIT بسلوك يشبه ${platform}`, async () => {
    const file = emptyDb();
    let rollbacks = 0;
    await assert.rejects(
      migrate(file, MIGRATIONS, (db) => {
        const rollback = db.rollbackTransaction.bind(db);
        db.rollbackTransaction = () => (rollbacks++, rollback());
        db.commitTransaction = async () => {
          if (endsTransaction) await rollback();
          throw new Error("commit failed");
        };
      }),
      /commit failed/,
    );
    assert.equal(rollbacks, endsTransaction ? 0 : 1);
    assert.equal(dump(file).schema.length, 0);
  });
}

for (const table of ["settings", "audit_logs", "account_transactions", "returns"]) {
  test(`جدول ${table} مفقود: رفض دون إنشائه`, async () => {
    const file = v1Db();
    exec(file, `PRAGMA foreign_keys=OFF; DROP TABLE ${table}`);
    await rejectsUnchanged(file, new RegExp(`${table}: جدول مفقود`));
  });
}

test("عمود NULL اختياري وفهرس مفقودان: يضافان", async () => {
  const file = v1Db();
  exec(file, "ALTER TABLE resellers DROP COLUMN notes; DROP INDEX idx_delivery_items_delivery");
  await migrate(file);
  assert.equal(dump(file).data.resellers[0].notes, null);
  await assertCanonicalShape(file);
});

const mismatches = {
  "عمود أساسي مفقود": ["  updated_at TEXT NOT NULL,\n  posted_at TEXT,\n  reversed_at TEXT,\n  FOREIGN KEY (reseller_id) REFERENCES resellers(id)\n)", "  posted_at TEXT,\n  reversed_at TEXT,\n  FOREIGN KEY (reseller_id) REFERENCES resellers(id)\n)"],
  "نوع عمود مختلف": ["amount INTEGER NOT NULL CHECK", "amount TEXT NOT NULL CHECK"],
  "NOT NULL مفقود": ["name TEXT NOT NULL,", "name TEXT,"],
  "DEFAULT مختلف": ["DEFAULT 'draft'", "DEFAULT 'posted'"],
  "Primary Key مفقود": ["key TEXT PRIMARY KEY", "key TEXT"],
  "Foreign Key مفقود": [",\n  FOREIGN KEY (category_id) REFERENCES card_categories(id)", ""],
  "UNIQUE مفقود": ["document_number TEXT NOT NULL UNIQUE", "document_number TEXT NOT NULL"],
  "CHECK مفقود": ["CHECK (debit > 0 OR credit > 0),", ""],
  "CHECK مختلف": ["CHECK (amount > 0)", "CHECK (amount >= 0)"],
  "فهرس مختلف": ["ON account_transactions(reference_type, reference_id)\n  WHERE reversal_of IS NULL", "ON account_transactions(reference_type, reference_id)"],
};

for (const [name, [from, to]] of Object.entries(mismatches)) {
  test(`${name}: رفض دون تعديل`, async () => {
    // عند إسقاط عمود يجب حذفه أيضا من جمل الإدراج.
    const file = v1Db((sql) => {
      assert.ok(sql.includes(from), name);
      let out = sql.replace(from, to);
      if (name === "عمود أساسي مفقود") out = out.replace(/^INSERT INTO (deliveries|payments|returns) .*$/gm, "");
      return out;
    });
    await rejectsUnchanged(file, /لا تطابق المخطط/);
  });
}

test("trigger غير متوقع: رفض", async () => {
  const file = v1Db();
  exec(file, "CREATE TRIGGER t AFTER INSERT ON payments BEGIN DELETE FROM audit_logs; END");
  await rejectsUnchanged(file, /trigger/);
});

test("إصدار أحدث: رفض دون تعديل", async () => {
  const file = v1Db();
  exec(file, "INSERT INTO schema_migrations VALUES (9,'x')");
  await rejectsUnchanged(file, /أحدث/);
});

test("Foreign Keys والقيود فعالة", async () => {
  const db = new Conn(v1Db());
  await db.open();
  await assert.rejects(db.run("DELETE FROM resellers"), /constraint/i);
  await assert.rejects(db.run("UPDATE payments SET amount=0"), /constraint/i);
  assert.equal((await db.query("PRAGMA foreign_key_check")).values.length, 0);
  db.close();
});
