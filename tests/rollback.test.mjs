// فشل ROLLBACK. محاكاة فوق node:sqlite؛ ليست Android Native ولا jeep-sqlite.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const path = (name) => fileURLToPath(new URL(`./support/${name}`, import.meta.url));

function run(scenario, STORAGE = "{}") {
  const child = spawnSync(
    process.execPath,
    ["--import", new URL("./support/register.mjs", import.meta.url).href,
      path("unsafe-scenario.mjs"), scenario],
    { encoding: "utf8", env: { ...process.env, STORAGE }, timeout: 30_000 },
  );
  assert.equal(child.status, 0, child.stderr || String(child.error));
  return child.stdout;
}

for (const [scenario, title] of [
  ["rollbackThrows", "فشل العملية وROLLBACK: حظر القراءة والكتابة والحفظ والنسخ والمراجع القديمة"],
  ["commitAndRollbackThrow", "فشل COMMIT ثم ROLLBACK يحظر"],
  ["stateCheckThrows", "تعذر فحص حالة المعاملة يحظر"],
  ["stillActiveAfterRollback", "بقاء المعاملة نشطة بعد ROLLBACK يحظر"],
  ["directRollbackThrows", "فشل ROLLBACK يدوي على مرجع محفوظ يحظر"],
  ["queryInFlight", "نتيجة قراءة بدأت قبل الحظر لا تُسلَّم"],
  ["restoreRollbackThrows", "فشل ROLLBACK أثناء الاستعادة يحظر"],
  ["migrationRollbackThrows", "فشل ROLLBACK أثناء migration يحظر دون إغلاق أو حفظ"],
  ["commitSucceedsThenThrows", "COMMIT نجح ثم رمى خطأ: النتيجة غير مؤكدة فيُحظر"],
  ["commitSucceedsFlagStuck", "COMMIT نجح ثم رمى والمعاملة تبدو نشطة: يُحظر"],
  ["restoreCommitUncertain", "COMMIT غير مؤكد أثناء الاستعادة يحظر"],
  ["beginThrowsActiveRollbackSucceeds", "فشل BEGIN مع معاملة نشطة وتراجع ناجح لا يحظر"],
  ["beginThrowsActiveRollbackThrows", "فشل BEGIN مع معاملة نشطة وتعذر التراجع يحظر"],
  ["beginThrowsStateUnknown", "فشل BEGIN وتعذر فحص الحالة يحظر"],
  ["beginThrowsInactive", "فشل BEGIN دون معاملة نشطة لا يحظر"],
  ["rollbackSucceeds", "التراجع الناجح لا يحظر"],
  ["nativeActiveAfterReload", "Android: معاملة أصلية مفتوحة بعد إعادة التحميل تحظر دون إغلاقها"],
  ["nativeNoConnection", "Android: لا اتصال أصلياً فيبدأ عادياً"],
  ["nativeIdleConnection", "Android: اتصال أصلي دون معاملة يبدأ عادياً"],
  ["nativeCheckFails", "Android: تعذر الفحص الأصلي يوقف التهيئة قبل أي استدعاء"],
]) {
  test(title, () => void run(scenario));
}

test("إعادة تحميل WebView لا ترفع الحظر ولا تلمس الإضافة", () => {
  run("afterReload", run("poisonForReload"));
});

for (const [title, value] of [
  ["JSON غير صالح", "{bad"],
  ["قيمة فارغة", ""],
  ["null", "null"],
  ["بنية خاطئة", "{}"],
  ["أنواع خاطئة", '{"original":1}'],
]) {
  test(`علامة حظر تالفة (${title}) تمنع التهيئة`, () => {
    run("markerPresent", JSON.stringify({ "irm.database-unsafe": value }));
  });
}

for (const [scenario, title] of [
  ["readThrows", "فشل قراءة العلامة يحظر"],
  ["storageNull", "sessionStorage غير موجودة تحظر"],
  ["storageAccessThrows", "منع الوصول إلى sessionStorage يحظر"],
  ["readFailsMidSession", "فشل القراءة أثناء الجلسة يحظر المراجع القديمة"],
  ["writeFailsBeforeInit", "فشل الكتابة يمنع التهيئة قبل أي استدعاء"],
  ["writeFailsBeforeTransaction", "فشل الكتابة يمنع المعاملة والاستعادة قبل BEGIN"],
]) {
  test(title, () => void run(scenario));
}

for (const [scenario, title] of [
  ["blockPersistFails", "فشل حفظ علامة الحظر: الحظر يبقى بعد إعادة التحميل"],
  ["dieDuringTransaction", "إعادة التحميل أثناء معاملة تحظر"],
  ["removeFails", "تعذر حذف علامة المعاملة يحظر بعد إعادة التحميل"],
]) {
  test(title, () => {
    run("markerPresent", run(scenario));
  });
}
