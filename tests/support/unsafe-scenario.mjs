// سيناريو واحد لكل عملية Node، لأن الحظر حالة عامة لا تُرفع.
// المحاكاة فوق node:sqlite؛ ليست Android Native ولا jeep-sqlite.
import assert from "node:assert/strict";
import { dump, emptyDb } from "./db.mjs";

process.env.DBFILE = emptyDb();

const storage = new Map(Object.entries(JSON.parse(process.env.STORAGE ?? "{}")));
globalThis.sessionStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};
console.error = () => {};

const { CapacitorSQLite, Conn, SQLiteConnection } = await import(
  "@capacitor-community/sqlite"
);
const { Capacitor } = await import("@capacitor/core");

// كل ما يصل إلى الاتصال الخام أو إلى الإضافة يُسجَّل هنا.
const calls = [];
for (const [proto, names] of [
  [Conn.prototype, ["open", "close", "query", "execute", "run", "beginTransaction",
    "commitTransaction", "rollbackTransaction", "isTransactionActive", "executeTransaction"]],
  [SQLiteConnection.prototype, ["saveToStore", "closeConnection", "createConnection",
    "checkConnectionsConsistency", "retrieveConnection"]],
]) {
  for (const name of names) {
    const real = proto[name];
    proto[name] = function (...args) {
      calls.push(name);
      return real.apply(this, args);
    };
  }
}

const database = await import("@/lib/database");
const tx = await import("@/lib/database/transaction");
const { backupService } = await import("@/lib/backup/backup.service");

const { getDatabase, saveDatabase } = database;
const { runTransaction, runRead, runExclusive, DatabaseUnsafeError } = tx;

const boom = new Error("original failure");
const rollbackBoom = new Error("rollback failure");
const fail = (name, error) => {
  Conn.prototype[name] = async () => {
    calls.push(name);
    throw error;
  };
};
const rejectsUnsafe = (promise) => assert.rejects(promise, DatabaseUnsafeError);
const caught = (promise) =>
  promise.then(() => assert.fail("resolved"), (error) => error);

const insert = (db) =>
  db.run(
    "INSERT INTO card_categories (name, wholesale_price, created_at, updated_at) VALUES ('dirty', 1, 'x', 'x')",
    [],
    false,
  );
const failingWrite = () =>
  runTransaction(async (db) => {
    await insert(db);
    throw boom;
  });

/** بعد الحظر: لا شيء يصل إلى الاتصال، ولا حفظ ولا إغلاق. */
async function assertBlocked(stale, backup) {
  const before = calls.length;
  let ran = 0;
  const spy = async () => void ran++;

  await rejectsUnsafe(runRead(spy));
  await rejectsUnsafe(runTransaction(spy));
  await rejectsUnsafe(getDatabase());
  await rejectsUnsafe(saveDatabase());
  if (backup) {
    await rejectsUnsafe(backupService.createBackup());
    await assert.rejects(backupService.restoreBackup(backup), DatabaseUnsafeError);
  }
  if (stale) {
    for (const name of ["query", "run", "execute", "beginTransaction", "commitTransaction",
      "rollbackTransaction", "isTransactionActive", "executeTransaction", "open", "close"]) {
      await rejectsUnsafe(stale[name]("SELECT 1"));
    }
  }
  assert.equal(ran, 0, "callback نُفذ بعد الحظر");
  assert.deepEqual(calls.slice(before), []);
  // الطابور نفسه ما زال يعمل.
  assert.equal(await runExclusive(async () => "alive"), "alive");
}

async function setup() {
  const stale = await getDatabase();
  const backup = (await backupService.createBackup()).content;
  calls.length = 0;
  return { stale, backup };
}

const scenarios = {
  // فشل العمل وفشل ROLLBACK، مع عمليات مصطفة خلفه.
  async rollbackThrows() {
    const { stale, backup } = await setup();
    fail("rollbackTransaction", rollbackBoom);
    let attempts = 0;
    let queued = 0;
    const first = caught(
      runTransaction(async (db) => {
        attempts++;
        await insert(db);
        throw boom;
      }),
    );
    const write = caught(runTransaction(async () => queued++));
    const read = caught(runRead(async () => queued++));

    const error = await first;
    assert.ok(error instanceof DatabaseUnsafeError);
    assert.equal(error.originalError, boom);
    assert.equal(error.rollbackError, rollbackBoom);
    assert.ok((await write) instanceof DatabaseUnsafeError);
    assert.ok((await read) instanceof DatabaseUnsafeError);
    assert.equal(queued, 0);
    assert.equal(attempts, 1, "أعيدت العملية تلقائياً");
    assert.ok(!calls.includes("commitTransaction"));
    assert.ok(!calls.includes("saveToStore"));
    assert.ok(!calls.includes("closeConnection"));
    await assertBlocked(stale, backup);
  },

  async commitAndRollbackThrow() {
    const { stale } = await setup();
    fail("commitTransaction", boom);
    fail("rollbackTransaction", rollbackBoom);
    const error = await caught(runTransaction(insert));
    assert.equal(error.originalError, boom);
    assert.equal(error.rollbackError, rollbackBoom);
    await assertBlocked(stale);
  },

  async stateCheckThrows() {
    const { stale } = await setup();
    fail("isTransactionActive", rollbackBoom);
    const error = await caught(failingWrite());
    assert.equal(error.originalError, boom);
    assert.equal(error.rollbackError, rollbackBoom);
    await assertBlocked(stale);
  },

  async stillActiveAfterRollback() {
    const { stale } = await setup();
    Conn.prototype.rollbackTransaction = async () => {};
    const error = await caught(failingWrite());
    assert.ok(error instanceof DatabaseUnsafeError);
    assert.equal(error.originalError, boom);
    await assertBlocked(stale);
  },

  // مسار /db-test: تراجع يدوي على مرجع محفوظ خارج الطابور.
  async directRollbackThrows() {
    const { stale } = await setup();
    await stale.beginTransaction();
    fail("rollbackTransaction", rollbackBoom);
    const error = await caught(stale.rollbackTransaction());
    assert.equal(error.rollbackError, rollbackBoom);
    await assertBlocked(stale);
  },

  async queryInFlight() {
    const { stale } = await setup();
    let release;
    const real = Conn.prototype.query;
    Conn.prototype.query = () => new Promise((resolve) => (release = resolve));
    const pending = caught(stale.query("SELECT 1"));
    await new Promise((resolve) => setImmediate(resolve));
    Conn.prototype.query = real;
    fail("rollbackTransaction", rollbackBoom);
    await rejectsUnsafe(failingWrite());
    release({ values: [{ dirty: 1 }] });
    assert.ok((await pending) instanceof DatabaseUnsafeError);
  },

  async restoreRollbackThrows() {
    const { stale, backup } = await setup();
    fail("execute", boom);
    fail("rollbackTransaction", rollbackBoom);
    const error = await caught(backupService.restoreBackup(backup));
    assert.ok(error instanceof DatabaseUnsafeError);
    assert.equal(error.originalError, boom);
    assert.equal(error.rollbackError, rollbackBoom);
    assert.ok(!calls.includes("saveToStore"));
    await assertBlocked(stale, backup);
  },

  async migrationRollbackThrows() {
    fail("commitTransaction", boom);
    fail("rollbackTransaction", rollbackBoom);
    const error = await caught(getDatabase());
    let unsafe = error;
    while (unsafe && !(unsafe instanceof DatabaseUnsafeError)) unsafe = unsafe.cause;
    assert.equal(unsafe.originalError, boom);
    assert.equal(unsafe.rollbackError, rollbackBoom);
    assert.ok(!calls.includes("closeConnection"));
    assert.ok(!calls.includes("saveToStore"));
    await assertBlocked();
  },

  // ضابط: التراجع الناجح لا يحظر، ويرمي الخطأ الأصلي نفسه.
  async rollbackSucceeds() {
    await setup();
    assert.equal(await caught(failingWrite()), boom);
    const rows = await runRead((db) => db.query("SELECT * FROM card_categories"));
    assert.equal(rows.values.length, 0);
    await saveDatabase();
    assert.equal(storage.size, 0);
  },

  // COMMIT نجح فعلاً ثم رمى الاستدعاء (سلوك Android: المعاملة غير نشطة).
  async commitSucceedsThenThrows() {
    const { stale, backup } = await setup();
    const commit = Conn.prototype.commitTransaction;
    Conn.prototype.commitTransaction = async function () {
      await commit.call(this);
      throw boom;
    };
    let queued = 0;
    const first = caught(runTransaction(insert));
    const next = caught(runTransaction(async () => queued++));
    const error = await first;
    assert.ok(error instanceof DatabaseUnsafeError);
    assert.equal(error.originalError, boom);
    assert.equal(error.rollbackError, undefined);
    assert.ok((await next) instanceof DatabaseUnsafeError);
    assert.equal(queued, 0);
    assert.equal(dump(process.env.DBFILE).data.card_categories.length, 1);
    assert.ok(!calls.includes("rollbackTransaction"));
    assert.ok(!calls.includes("saveToStore"));
    assert.equal(storage.size, 1);
    await assertBlocked(stale, backup);
  },

  // COMMIT نجح ثم رمى، والعلم ما زال "نشطة" (سلوك jeep-sqlite).
  async commitSucceedsFlagStuck() {
    const { stale } = await setup();
    Conn.prototype.commitTransaction = async function () {
      this.db.exec("COMMIT");
      throw boom;
    };
    const error = await caught(runTransaction(insert));
    assert.ok(error instanceof DatabaseUnsafeError);
    assert.equal(error.originalError, boom);
    assert.match(error.rollbackError.message, /no transaction is active/);
    await assertBlocked(stale);
  },

  async restoreCommitUncertain() {
    const { stale, backup } = await setup();
    const commit = Conn.prototype.commitTransaction;
    Conn.prototype.commitTransaction = async function () {
      await commit.call(this);
      throw boom;
    };
    const error = await caught(backupService.restoreBackup(backup));
    assert.ok(error instanceof DatabaseUnsafeError);
    assert.equal(error.originalError, boom);
    assert.ok(!calls.includes("saveToStore"));
    await assertBlocked(stale, backup);
  },

  // BEGIN بدأ فعلاً ثم رمى، والتراجع ينجح: لا حظر.
  async beginThrowsActiveRollbackSucceeds() {
    const { stale } = await setup();
    const begin = Conn.prototype.beginTransaction;
    Conn.prototype.beginTransaction = async function () {
      await begin.call(this);
      throw boom;
    };
    let ran = 0;
    assert.equal(await caught(runTransaction(async () => ran++)), boom);
    assert.equal(ran, 0);
    assert.ok(calls.includes("rollbackTransaction"));
    assert.equal((await stale.isTransactionActive()).result, false);
    Conn.prototype.beginTransaction = begin;
    await runTransaction(insert);
    assert.equal(storage.size, 0);
  },

  async beginThrowsActiveRollbackThrows() {
    const { stale, backup } = await setup();
    const begin = Conn.prototype.beginTransaction;
    Conn.prototype.beginTransaction = async function () {
      await begin.call(this);
      throw boom;
    };
    fail("rollbackTransaction", rollbackBoom);
    let ran = 0;
    const error = await caught(runTransaction(async () => ran++));
    assert.ok(error instanceof DatabaseUnsafeError);
    assert.equal(error.originalError, boom);
    assert.equal(error.rollbackError, rollbackBoom);
    assert.equal(ran, 0);
    await assertBlocked(stale, backup);
  },

  async beginThrowsStateUnknown() {
    const { stale } = await setup();
    fail("beginTransaction", boom);
    fail("isTransactionActive", rollbackBoom);
    const error = await caught(failingWrite());
    assert.equal(error.originalError, boom);
    assert.equal(error.rollbackError, rollbackBoom);
    await assertBlocked(stale);
  },

  async beginThrowsInactive() {
    await setup();
    const begin = Conn.prototype.beginTransaction;
    fail("beginTransaction", boom);
    assert.equal(await caught(failingWrite()), boom);
    Conn.prototype.beginTransaction = begin;
    await runTransaction(insert);
    assert.equal(storage.size, 0);
  },

  // STORAGE تحوي علامة (سليمة أو تالفة): لا تهيئة ولا أي استدعاء للإضافة.
  async markerPresent() {
    await assertBlocked();
    assert.deepEqual(calls, []);
  },

  async readThrows() {
    sessionStorage.getItem = () => {
      throw new Error("read denied");
    };
    await assertBlocked();
    assert.deepEqual(calls, []);
  },

  async storageNull() {
    globalThis.sessionStorage = null;
    await assertBlocked();
    assert.deepEqual(calls, []);
  },

  async storageAccessThrows() {
    Object.defineProperty(globalThis, "sessionStorage", {
      get() {
        throw new Error("SecurityError");
      },
    });
    await assertBlocked();
    assert.deepEqual(calls, []);
  },

  async readFailsMidSession() {
    const { stale, backup } = await setup();
    sessionStorage.getItem = () => {
      throw new Error("read denied");
    };
    await rejectsUnsafe(stale.query("SELECT 1"));
    assert.deepEqual(calls, []);
    await assertBlocked(stale, backup);
  },

  // فشل الكتابة (رمياً أو صمتاً) يمنع التهيئة، وتنجح المحاولة بعد عودتها.
  async writeFailsBeforeInit() {
    const real = sessionStorage.setItem;
    for (const setItem of [() => { throw new Error("quota"); }, () => {}]) {
      sessionStorage.setItem = setItem;
      await assert.rejects(getDatabase(), /تخزين الجلسة/);
      await assert.rejects(runRead(async () => assert.fail("ran")), /تخزين الجلسة/);
      assert.deepEqual(calls, []);
    }
    sessionStorage.setItem = real;
    await getDatabase();
  },

  async writeFailsBeforeTransaction() {
    const { backup } = await setup();
    sessionStorage.setItem = () => {
      throw new Error("quota");
    };
    let ran = 0;
    await assert.rejects(runTransaction(async () => ran++), /تخزين الجلسة/);
    await assert.rejects(backupService.restoreBackup(backup), /تخزين الجلسة/);
    assert.equal(ran, 0);
    assert.ok(!calls.includes("beginTransaction"));
    assert.ok(!calls.includes("execute"));
    assert.ok(!calls.includes("run"));
    assert.ok(!calls.includes("saveToStore"));
  },

  // فشل حفظ علامة الحظر نفسها: علامة المعاملة تبقى.
  async blockPersistFails() {
    const { stale } = await setup();
    const real = sessionStorage.setItem;
    sessionStorage.setItem = (key, value) => {
      if (key === "irm.database-unsafe") throw new Error("quota");
      real(key, value);
    };
    fail("rollbackTransaction", rollbackBoom);
    await rejectsUnsafe(failingWrite());
    await assertBlocked(stale);
    assert.deepEqual([...storage.keys()], ["irm.transaction-pending"]);
    process.stdout.write(JSON.stringify(Object.fromEntries(storage)));
  },

  async dieDuringTransaction() {
    await setup();
    await runTransaction(async (db) => {
      await insert(db);
      process.stdout.write(JSON.stringify(Object.fromEntries(storage)));
      process.exit(0);
    });
  },

  // تعذر حذف العلامة بعد COMMIT مؤكد: الجلسة تكمل، وإعادة التحميل تحظر.
  async removeFails() {
    await setup();
    sessionStorage.removeItem = () => {
      throw new Error("remove denied");
    };
    await runTransaction(insert);
    await runRead((db) => db.query("SELECT 1"));
    await runTransaction(insert);
    assert.ok(calls.includes("saveToStore"));
    process.stdout.write(JSON.stringify(Object.fromEntries(storage)));
  },

  // يشغَّل بـ STORAGE المحفوظ من جلسة محظورة.
  async afterReload() {
    const error = await caught(getDatabase());
    assert.ok(error instanceof DatabaseUnsafeError);
    assert.equal(error.originalError.message, boom.message);
    assert.equal(error.rollbackError.message, rollbackBoom.message);
    await assertBlocked();
    assert.deepEqual(calls, []);
  },

  async poisonForReload() {
    await setup();
    fail("rollbackTransaction", rollbackBoom);
    await rejectsUnsafe(failingWrite());
    process.stdout.write(JSON.stringify(Object.fromEntries(storage)));
  },

  // Android: اتصال أصلي ما زال داخل معاملة، وذاكرة JavaScript جديدة.
  async nativeActiveAfterReload() {
    Capacitor.getPlatform = () => "android";
    CapacitorSQLite.isTransactionActive = async () => ({ result: true });
    await rejectsUnsafe(getDatabase());
    await assertBlocked();
    // لا checkConnectionsConsistency (يغلق الاتصال) ولا أي استدعاء آخر.
    assert.deepEqual(calls, []);
    assert.equal(storage.size, 1);
  },

  async nativeNoConnection() {
    Capacitor.getPlatform = () => "android";
    CapacitorSQLite.isTransactionActive = async () => {
      throw new Error("IsTransactionActive: No available connection for database internet_reseller_manager");
    };
    await getDatabase();
    await runRead((db) => db.query("SELECT 1"));
  },

  async nativeIdleConnection() {
    Capacitor.getPlatform = () => "android";
    CapacitorSQLite.isTransactionActive = async () => ({ result: false });
    await getDatabase();
  },

  async nativeCheckFails() {
    Capacitor.getPlatform = () => "android";
    CapacitorSQLite.isTransactionActive = async () => {
      throw new Error("bridge error");
    };
    await assert.rejects(getDatabase(), /تعذر التأكد/);
    assert.deepEqual(calls, []);
  },
};

await scenarios[process.argv[2]]();
