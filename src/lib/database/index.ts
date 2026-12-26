
import { Capacitor } from "@capacitor/core";
import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection,
} from "@capacitor-community/sqlite";
import { defineCustomElements } from "jeep-sqlite/loader";

import { runMigrations } from "./migrations/migrator";
import {
  assertDatabaseSafe,
  assertSafetyStorageWritable,
  guardConnection,
  isDatabaseUnsafe,
  markDatabaseUnsafe,
} from "./safety";

const DATABASE_NAME = "internet_reseller_manager";
// إصدار اتصال الإضافة (لا يُستخدم لأننا لا نسجل upgrade statements).
// إصدار بنية القاعدة يُحدَّد من MIGRATIONS وجدول schema_migrations.
const PLUGIN_CONNECTION_VERSION = 1;

const sqlite = new SQLiteConnection(CapacitorSQLite);

let database: SQLiteDBConnection | null = null;
let initializationPromise: Promise<SQLiteDBConnection> | null = null;

async function initializeWebStore(): Promise<void> {
  await defineCustomElements(window);

  if (!document.querySelector("jeep-sqlite")) {
    const jeepSqlite = document.createElement("jeep-sqlite");
    document.body.appendChild(jeepSqlite);
  }

  await customElements.whenDefined("jeep-sqlite");
  await sqlite.initWebStore();
}

async function openConnection(): Promise<SQLiteDBConnection> {
  const consistency = await sqlite.checkConnectionsConsistency();
  const connectionExists = await sqlite.isConnection(DATABASE_NAME, false);

  if (consistency.result && connectionExists.result) {
    return sqlite.retrieveConnection(DATABASE_NAME, false);
  }

  return sqlite.createConnection(
    DATABASE_NAME,
    false,
    "no-encryption",
    PLUGIN_CONNECTION_VERSION,
    false,
  );
}

/**
 * بعد إعادة تحميل WebView قد يبقى اتصال Android الأصلي داخل معاملة، و
 * checkConnectionsConsistency يغلقه. لذلك يُسأل الأصلي قبل أي استدعاء آخر.
 */
async function assertNoNativeTransaction(): Promise<void> {
  if (Capacitor.getPlatform() !== "android") return;

  let active: boolean | undefined;

  try {
    active = (
      await CapacitorSQLite.isTransactionActive({ database: DATABASE_NAME })
    ).result;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // لا اتصال أصلياً أو غير مفتوح: بدء عادي.
    if (/No available connection|not opened/i.test(message)) return;
    throw new Error("تعذر التأكد من حالة اتصال قاعدة البيانات.", {
      cause: error,
    });
  }

  if (active) {
    throw markDatabaseUnsafe(
      new Error("بقيت معاملة مفتوحة من جلسة سابقة."),
      new Error("لم يتأكد التراجع عنها قبل إعادة التحميل."),
    );
  }
}

async function createDatabase(): Promise<SQLiteDBConnection> {
  assertSafetyStorageWritable();
  await assertNoNativeTransaction();

  if (Capacitor.getPlatform() === "web") {
    await initializeWebStore();
  }

  const connection = await openConnection();
  const db = guardConnection(connection);

  try {
    await connection.open();
    await runMigrations(db);
    await saveDatabase();
  } catch (error) {
    // إغلاق الاتصال حتى تبدأ المحاولة التالية من حالة نظيفة.
    // الإغلاق قد يحفظ أو يتراجع، فلا يُلمس الاتصال المحظور.
    if (!isDatabaseUnsafe()) {
      try {
        await sqlite.closeConnection(DATABASE_NAME, false);
      } catch (closeError) {
        console.error("Failed to close database connection:", closeError);
      }
    }

    throw error;
  }

  return db;
}

export async function getDatabase(): Promise<SQLiteDBConnection> {
  assertDatabaseSafe();

  if (database) {
    return database;
  }

  // لا يُنشر الاتصال في `database` إلا بعد نجاح الـ migrations،
  // حتى لا يستخدمه أي Repository قبل اكتمال التهيئة.
  if (!initializationPromise) {
    initializationPromise = createDatabase()
      .then((db) => {
        database = db;
        return db;
      })
      .catch((error) => {
        initializationPromise = null;
        throw error;
      });
  }

  return initializationPromise;
}

export async function saveDatabase(): Promise<void> {
  assertDatabaseSafe();

  if (Capacitor.getPlatform() === "web") {
    await sqlite.saveToStore(DATABASE_NAME);
  }
}

/**
 * يغلق القاعدة ويفتحها من جديد من التخزين الدائم. للاستعادة فقط، ومن داخل
 * runExclusive حتى لا يستخدم أحد الاتصال أثناء إغلاقه.
 */
export async function reopenDatabase(): Promise<SQLiteDBConnection> {
  const db = await getDatabase();

  try {
    await db.close();
    await db.open();
    await db.execute("PRAGMA foreign_keys = ON;", false);
  } catch (error) {
    // اتصال لم يُفتح لا يبقى منشوراً: المحاولة التالية تنشئ اتصالاً جديداً.
    database = null;
    initializationPromise = null;

    try {
      await sqlite.closeConnection(DATABASE_NAME, false);
    } catch (closeError) {
      console.error("Failed to close database connection:", closeError);
    }

    throw error;
  }

  return db;
}

// دوال متوافقة مع الواجهة السابقة، وتمر عبر BackupService الآمن.
// (importFromJson في الإضافة يحذف ملف القاعدة على Android قبل الاستيراد.)
async function loadBackupService() {
  const { backupService } = await import("@/lib/backup/backup.service");
  return backupService;
}

export async function exportDatabaseBackup(): Promise<string> {
  const service = await loadBackupService();
  return (await service.createBackup()).content;
}

export async function validateDatabaseBackup(json: string): Promise<boolean> {
  const service = await loadBackupService();
  service.validateBackup(json);
  return true;
}

export async function importDatabaseBackup(json: string): Promise<void> {
  const service = await loadBackupService();
  await service.restoreBackup(json);
}
