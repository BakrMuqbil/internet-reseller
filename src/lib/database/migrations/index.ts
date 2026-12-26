import type { Migration } from "./types";
import { INITIAL_SCHEMA } from "./v001-initial-schema";

// أضف كل تغيير جديد في نهاية القائمة برقم أكبر بواحد.
export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: "initial_schema",
    statements: [
      ...INITIAL_SCHEMA.tables.map((table) => table.sql),
      ...INITIAL_SCHEMA.indexes.map((index) => index.sql),
    ],
  },
];

export const LATEST_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;
