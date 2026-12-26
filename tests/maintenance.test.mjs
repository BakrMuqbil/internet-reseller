// حماية أدوات الصيانة: خارج بناء الإنتاج، ومعطلة إن دخلته.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";

const { assertMaintenanceAllowed } = await import("@/lib/maintenance");
const { default: config } = await import("../next.config.ts");

const app = (path) => new URL(`../src/app/${path}`, import.meta.url);

/** قاعدة Next: الملف صفحة إذا كان اسمه page.<امتداد مسجل> بالضبط. */
const isRoute = (dir, phase) =>
  config(phase).pageExtensions.some((extension) => existsSync(app(`${dir}/page.${extension}`)));

for (const dir of ["db-test", "cleanup-resellers"]) {
  test(`/${dir} موجودة في التطوير وغائبة عن بناء الإنتاج`, () => {
    assert.equal(isRoute(dir, "phase-development-server"), true);
    assert.equal(isRoute(dir, "phase-production-build"), false);
    assert.equal(isRoute(dir, "phase-export"), false);
  });
}

test("صفحات التطبيق باقية في بناء الإنتاج", () => {
  for (const dir of ["", "backup", "dashboard", "resellers", "reports", "settings"]) {
    assert.equal(isRoute(dir, "phase-production-build"), true, dir);
  }
});

test("التنفيذ نفسه مرفوض في الإنتاج", () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    assert.throws(assertMaintenanceAllowed, /الإنتاج/);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
