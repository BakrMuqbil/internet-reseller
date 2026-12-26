import assert from "node:assert/strict";
import { test } from "node:test";
import { exec, v1Db } from "./support/db.mjs";

process.env.DBFILE = v1Db();
const { getDatabase } = await import("@/lib/database");

test("فشل التهيئة لا يمنع إعادة المحاولة، والتهيئة المتزامنة واحدة", async () => {
  exec(process.env.DBFILE, "INSERT INTO schema_migrations VALUES (9,'x')");
  await assert.rejects(getDatabase(), /أحدث/);
  exec(process.env.DBFILE, "DELETE FROM schema_migrations WHERE version=9");
  const [a, b] = await Promise.all([getDatabase(), getDatabase()]);
  assert.equal(a, b);
});
