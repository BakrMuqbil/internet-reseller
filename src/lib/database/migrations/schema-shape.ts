import type { MigrationDb, TableShape, IndexShape } from "./types";

type Row = Record<string, unknown>;

async function rows(db: MigrationDb, sql: string): Promise<Row[]> {
  return ((await db.query(sql)).values ?? []) as Row[];
}

const quote = (name: string) => `'${name.replace(/'/g, "''")}'`;

/** يحذف التعليقات والفراغات ويوحد حالة الأحرف خارج النصوص المقتبسة. */
function normalizeSql(sql: string): string {
  return (sql.match(/'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\/|[^'/-]+|./g) ?? [])
    .map((part) => {
      if (part.startsWith("'")) return part;
      if (part.startsWith("--") || part.startsWith("/*")) return "";
      return part.replace(/\s+/g, "").toLowerCase();
    })
    .join("");
}

/** لا يوجد PRAGMA لقيود CHECK، لذا تُستخرج من نص إنشاء الجدول. */
function extractChecks(sql: string): string[] {
  const text = normalizeSql(sql);
  const checks: string[] = [];
  // كلمة check خارج النصوص، متبوعة بقوس.
  const tokens = /'(?:[^']|'')*'|check\(/g;

  for (let match = tokens.exec(text); match; match = tokens.exec(text)) {
    if (match[0] !== "check(") continue;

    const inner = /'(?:[^']|'')*'|[()]/g;
    inner.lastIndex = tokens.lastIndex;
    let depth = 1;

    for (let p = inner.exec(text); p; p = inner.exec(text)) {
      if (p[0] === "(") depth++;
      if (p[0] === ")" && --depth === 0) {
        checks.push(text.slice(tokens.lastIndex, p.index));
        break;
      }
    }
  }

  return checks.sort();
}

async function indexColumns(db: MigrationDb, index: string): Promise<string> {
  const info = await rows(db, `PRAGMA index_info(${quote(index)});`);
  return info.map((row) => String(row.name)).join(",");
}

export async function readIndexShape(
  db: MigrationDb,
  name: string,
): Promise<IndexShape | null> {
  const [master] = await rows(
    db,
    `SELECT tbl_name, sql FROM sqlite_master WHERE type = 'index' AND name = ${quote(name)};`,
  );
  if (!master) return null;

  const list = await rows(db, `PRAGMA index_list(${quote(String(master.tbl_name))});`);
  const entry = list.find((row) => row.name === name);
  const where = normalizeSql(String(master.sql ?? "")).split(")where")[1];

  return {
    table: String(master.tbl_name),
    unique: Number(entry?.unique) === 1,
    columns: await indexColumns(db, name),
    where: (where ?? "").replace(/;$/, ""),
  };
}

export async function readTableShape(
  db: MigrationDb,
  table: string,
): Promise<TableShape> {
  const columns: TableShape["columns"] = {};

  for (const row of await rows(db, `PRAGMA table_info(${quote(table)});`)) {
    columns[String(row.name)] = {
      type: String(row.type).toUpperCase(),
      notNull: Number(row.notnull) === 1,
      defaultValue: row.dflt_value == null ? null : String(row.dflt_value),
      primaryKey: Number(row.pk),
    };
  }

  const foreignKeys = (await rows(db, `PRAGMA foreign_key_list(${quote(table)});`))
    .map((row) =>
      [row.from, row.table, row.to, row.on_update, row.on_delete].join("|"),
    )
    .sort();

  // فهارس UNIQUE المعرفة داخل الجدول أو المضافة يدوياً (عدا المفتاح الأساسي).
  const uniques: string[] = [];

  for (const index of await rows(db, `PRAGMA index_list(${quote(table)});`)) {
    if (Number(index.unique) !== 1 || index.origin === "pk") continue;
    uniques.push(await indexColumns(db, String(index.name)));
  }

  const [master] = await rows(
    db,
    `SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ${quote(table)};`,
  );
  const sql = String(master?.sql ?? "");

  return {
    columns,
    foreignKeys,
    uniques: uniques.sort(),
    checks: extractChecks(sql),
    autoIncrement: normalizeSql(sql).includes("autoincrement"),
  };
}
