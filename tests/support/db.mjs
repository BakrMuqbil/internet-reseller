import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const fixture = (name) =>
  readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8");

const dir = mkdtempSync(join(tmpdir(), "irm-test-"));
let count = 0;

export const emptyDb = () => join(dir, `${++count}.db`);

export function exec(file, sql) {
  const db = new DatabaseSync(file);
  db.exec(sql);
  db.close();
}

// قاعدة أنشأها كود الإصدار السابق (256d3a3) ثم أضيفت لها إعدادات وسجل تدقيق.
export function v1Db(edit = (sql) => sql) {
  const file = emptyDb();
  exec(file, `PRAGMA foreign_keys=OFF;\n${edit(fixture("v1-database.sql"))}`);
  return file;
}

export function dump(file) {
  const db = new DatabaseSync(file);
  const all = (sql) => db.prepare(sql).all().map((row) => ({ ...row }));
  const schema = all("SELECT type, name, sql FROM sqlite_master ORDER BY name");
  const data = Object.fromEntries(
    schema
      .filter((o) => o.type === "table" && !o.name.startsWith("sqlite_"))
      .map((o) => [o.name, all(`SELECT * FROM ${o.name}`)]),
  );
  db.close();
  return { schema, data };
}
