// Fail Closed: إذا تعذر إثبات نتيجة المعاملة فحالة الاتصال غير معروفة، فيُحظر.
// لا يُغلق ولا يُحفظ ولا يُستعاد؛ لا يرفع الحظر إلا بدء التطبيق من جديد.
import type { SQLiteDBConnection } from "@capacitor-community/sqlite";

// sessionStorage تبقى بعد إعادة تحميل WebView وتزول بانتهاء الجلسة.
// غياب المفتاح وحده يعني «لا حظر»؛ وجوده بأي محتوى، أو تعذر قراءته، يحظر.
const BLOCK_KEY = "irm.database-unsafe";
// تُكتب قبل BEGIN، فلا يعتمد بقاء الحظر على نجاح كتابة لاحقة.
const PENDING_KEY = "irm.transaction-pending";
const PROBE_KEY = "irm.storage-probe";

const MESSAGE =
  "تعذر التأكد من نتيجة عملية في قاعدة البيانات، فأصبحت حالتها غير مؤكدة وحُظر استخدامها. لا تُعد إدخال العملية. أغلق التطبيق نهائياً (إيقاف إجباري) ثم افتحه وتحقق من السجل.";

export class DatabaseUnsafeError extends Error {
  originalError: unknown;
  rollbackError: unknown;

  constructor(originalError: unknown, rollbackError: unknown) {
    const reason =
      originalError instanceof Error ? ` (السبب: ${originalError.message})` : "";
    super(MESSAGE + reason, { cause: originalError ?? rollbackError });
    this.name = "DatabaseUnsafeError";
    this.originalError = originalError;
    this.rollbackError = rollbackError;
  }
}

let unsafe: DatabaseUnsafeError | null = null;
// هذه الجلسة كتبت علامة المعاملة بنفسها، فبقاؤها لا يعني انقطاعاً.
let ownsPendingMarker = false;

const describe = (error: unknown) =>
  error instanceof Error ? error.message : error === undefined ? undefined : String(error);

/** يكتب ويقرأ للتأكد؛ يرمي إن لم تُحفظ القيمة. */
function writeMarker(key: string, value: string): void {
  sessionStorage.setItem(key, value);
  if (sessionStorage.getItem(key) !== value) {
    throw new Error("لم تُحفظ العلامة.");
  }
}

function removeMarker(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch (error) {
    // تبقى العلامة، فيُحظر التشغيل بعد إعادة التحميل.
    console.error("Failed to remove database marker:", error);
  }
}

function storageError(cause: unknown): Error {
  return new Error(
    "تعذر استخدام تخزين الجلسة اللازم لحماية قاعدة البيانات. لم يُنفذ شيء.",
    { cause },
  );
}

/** يمنع التهيئة إذا تعذر حفظ علامة حظر لاحقاً. */
export function assertSafetyStorageWritable(): void {
  try {
    writeMarker(PROBE_KEY, "1");
  } catch (error) {
    throw storageError(error);
  }
  removeMarker(PROBE_KEY);
}

function persist(error: DatabaseUnsafeError): void {
  try {
    writeMarker(
      BLOCK_KEY,
      JSON.stringify({
        original: describe(error.originalError),
        rollback: describe(error.rollbackError),
      }),
    );
  } catch (storageFailure) {
    // علامة المعاملة المكتوبة قبل BEGIN تبقى وتحظر بعد إعادة التحميل.
    console.error("Failed to persist database block:", storageFailure);
    return;
  }
  removeMarker(PENDING_KEY);
}

function revive(saved: string): DatabaseUnsafeError {
  try {
    const { original, rollback } = JSON.parse(saved);
    const toError = (message: unknown) => {
      if (message === undefined) return undefined;
      if (typeof message !== "string") throw new Error("invalid marker");
      return new Error(message);
    };
    if (original === undefined && rollback === undefined) {
      throw new Error("invalid marker");
    }
    return new DatabaseUnsafeError(toError(original), toError(rollback));
  } catch {
    return new DatabaseUnsafeError(new Error("علامة الحظر تالفة."), undefined);
  }
}

function restore(): DatabaseUnsafeError | null {
  try {
    const blocked = sessionStorage.getItem(BLOCK_KEY);
    if (blocked !== null) return revive(blocked);

    if (!ownsPendingMarker && sessionStorage.getItem(PENDING_KEY) !== null) {
      return new DatabaseUnsafeError(
        new Error("انقطعت معاملة سابقة دون تأكيد نتيجتها."),
        undefined,
      );
    }

    return null;
  } catch (error) {
    return new DatabaseUnsafeError(
      new Error("تعذرت قراءة علامة الحظر.", { cause: error }),
      undefined,
    );
  }
}

export function assertDatabaseSafe(): void {
  unsafe ??= restore();
  if (unsafe) throw unsafe;
}

export function isDatabaseUnsafe(): boolean {
  unsafe ??= restore();
  return unsafe !== null;
}

/** يحظر القاعدة. أول حظر يبقى، ويُستكمل الخطأ الأصلي إن لم يكن معروفاً. */
export function markDatabaseUnsafe(
  originalError: unknown,
  rollbackError: unknown,
): DatabaseUnsafeError {
  if (!unsafe) {
    unsafe = new DatabaseUnsafeError(originalError, rollbackError);
  } else if (unsafe.originalError === undefined && originalError !== unsafe) {
    unsafe.originalError = originalError;
    unsafe.cause = originalError ?? unsafe.rollbackError;
  }

  persist(unsafe);
  console.error("Database blocked:", unsafe.originalError, unsafe.rollbackError);
  return unsafe;
}

/**
 * يغلف الاتصال حتى يخضع أي مرجع محفوظ منه للحظر. الاتصال الخام لا يخرج من
 * وحدة قاعدة البيانات.
 */
export function guardConnection(raw: SQLiteDBConnection): SQLiteDBConnection {
  return new Proxy(raw, {
    get(target, property) {
      const value = Reflect.get(target, property);
      if (typeof value !== "function") return value;

      return async (...args: unknown[]) => {
        assertDatabaseSafe();

        try {
          const result = await value.apply(target, args);
          // قراءة بدأت قبل الحظر لا تُسلَّم نتيجتها بعده.
          if (property === "query") assertDatabaseSafe();
          return result;
        } catch (error) {
          if (property !== "rollbackTransaction") throw error;
          throw markDatabaseUnsafe(undefined, error);
        }
      };
    },
  });
}

/**
 * BEGIN ثم work ثم COMMIT. عند الفشل، ولو في BEGIN نفسه، يتراجع عن أي معاملة
 * نشطة. تُحظر القاعدة ويُرمى DatabaseUnsafeError إذا لم يتأكد التراجع، أو فشل
 * COMMIT ولم تبق معاملة للتراجع عنها (ربما اعتُمدت). لا تبدأ المعاملة إن
 * تعذرت كتابة علامتها.
 */
export async function runAtomically<T>(
  db: Pick<
    SQLiteDBConnection,
    | "beginTransaction"
    | "commitTransaction"
    | "rollbackTransaction"
    | "isTransactionActive"
  >,
  work: () => Promise<T>,
): Promise<T> {
  let committing = false;

  try {
    writeMarker(PENDING_KEY, "1");
    ownsPendingMarker = true;
  } catch (error) {
    throw storageError(error);
  }

  try {
    await db.beginTransaction();
    const result = await work();
    committing = true;
    await db.commitTransaction();
    removeMarker(PENDING_KEY);
    return result;
  } catch (error) {
    let rolledBack = false;

    try {
      // قد يلغي SQLite المعاملة بنفسه، فلا يُنفذ ROLLBACK إلا إن كانت نشطة.
      if ((await db.isTransactionActive()).result) {
        await db.rollbackTransaction();

        if ((await db.isTransactionActive()).result) {
          throw new Error("المعاملة ما زالت نشطة بعد ROLLBACK.");
        }

        rolledBack = true;
      }
    } catch (rollbackError) {
      throw markDatabaseUnsafe(error, rollbackError);
    }

    if (committing && !rolledBack) throw markDatabaseUnsafe(error, undefined);

    // النتيجة مؤكدة: لا معاملة مفتوحة ولا اعتماد.
    removeMarker(PENDING_KEY);
    throw error;
  }
}
