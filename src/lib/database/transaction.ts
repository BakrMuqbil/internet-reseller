import type { SQLiteDBConnection } from "@capacitor-community/sqlite";

import { getDatabase, saveDatabase } from "./index";
import { runAtomically } from "./safety";

export { DatabaseUnsafeError } from "./safety";

/** العملية نُفذت (COMMIT نجح) لكن خطوة لاحقة فشلت؛ إعادة الإدخال تكررها. */
export class PostCommitError extends Error {
  constructor(cause: unknown) {
    super(
      "تم تسجيل العملية، لكن تعذر إكمال الحفظ أو القراءة بعدها. لا تُعد إدخالها؛ أعد فتح التطبيق وتحقق من السجل أولاً.",
      { cause },
    );
    this.name = "PostCommitError";
  }
}

/** ينفذ خطوة تلي COMMIT ويميز فشلها عن فشل العملية نفسها. */
export async function afterCommit<T>(step: () => Promise<T | null>): Promise<T> {
  try {
    const result = await step();
    if (result === null) throw new Error("السجل غير موجود بعد الحفظ.");
    return result;
  } catch (error) {
    throw new PostCommitError(error);
  }
}

// الاتصال واحد ومشترك، وSQLite لا يقبل معاملتين متداخلتين عليه.
let queue: Promise<unknown> = Promise.resolve();

async function execute<T>(
  work: (db: SQLiteDBConnection) => Promise<T>,
): Promise<T> {
  const db = await getDatabase();

  const result = await runAtomically(db, () => work(db));

  try {
    await saveDatabase();
  } catch (error) {
    throw new PostCommitError(error);
  }

  return result;
}

/**
 * ينفذ العمل كوحدة ذرية واحدة، بالتسلسل مع بقية المعاملات.
 * داخل work استخدم run مع transaction = false، ولا تستدع runTransaction.
 */
export function runTransaction<T>(
  work: (db: SQLiteDBConnection) => Promise<T>,
): Promise<T> {
  return runExclusive(() => execute(work));
}

/**
 * قراءة على الاتصال المشترك بالتسلسل مع الكتابة. SQLite لا يعزل الاتصال عن
 * نفسه، فالقراءة المباشرة أثناء معاملة ترى بيانات لم تُعتمد وقد تتراجع.
 * كل استعلامات work ترى الحالة نفسها. لا تستدعها من داخل runTransaction أو
 * runRead (تعلق الطابور)؛ استخدم db الممرر إليك.
 */
export function runRead<T>(
  work: (db: SQLiteDBConnection) => Promise<T>,
): Promise<T> {
  return runExclusive(async () => work(await getDatabase()));
}

/** ينفذ العمل منفرداً على الاتصال، دون فتح معاملة (الاستعادة والنسخ). */
export function runExclusive<T>(work: () => Promise<T>): Promise<T> {
  const result = queue.then(work);
  queue = result.catch(() => undefined);
  return result;
}
