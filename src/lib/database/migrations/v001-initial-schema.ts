import type { SchemaDefinition } from "./types";

// المخطط الأساسي كما أُنشئ في قواعد المستخدمين. لا يُعدَّل بعد الإصدار:
// أي تغيير لاحق يضاف كملف migration جديد (v002-...).
export const INITIAL_SCHEMA: SchemaDefinition = {
  tables: [
    {
      name: "resellers",
      sql: `CREATE TABLE IF NOT EXISTS resellers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  address TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);`,
      requiredColumns: ["id", "name", "status", "created_at", "updated_at"],
      optionalColumns: { contact_person: "TEXT", phone: "TEXT", address: "TEXT", notes: "TEXT" },
    },
    {
      name: "card_categories",
      sql: `CREATE TABLE IF NOT EXISTS card_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  face_value INTEGER CHECK (face_value IS NULL OR face_value >= 0),
  wholesale_price INTEGER NOT NULL CHECK (wholesale_price >= 0),
  retail_price INTEGER CHECK (retail_price IS NULL OR retail_price >= 0),
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);`,
      requiredColumns: ["id", "name", "face_value", "wholesale_price", "retail_price", "status", "created_at", "updated_at"],
      optionalColumns: { description: "TEXT" },
    },
    {
      name: "deliveries",
      sql: `CREATE TABLE IF NOT EXISTS deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_number TEXT NOT NULL UNIQUE,
  reseller_id INTEGER NOT NULL,
  document_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'posted', 'reversed')),
  total_amount INTEGER NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  posted_at TEXT,
  reversed_at TEXT,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id)
);`,
      requiredColumns: ["id", "document_number", "reseller_id", "document_date", "status", "total_amount", "created_at", "updated_at"],
      optionalColumns: { notes: "TEXT", posted_at: "TEXT", reversed_at: "TEXT" },
    },
    {
      name: "delivery_items",
      sql: `CREATE TABLE IF NOT EXISTS delivery_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  delivery_id INTEGER NOT NULL,
  category_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id),
  FOREIGN KEY (category_id) REFERENCES card_categories(id)
);`,
      requiredColumns: ["id", "delivery_id", "category_id", "quantity", "unit_price", "subtotal", "created_at"],
      optionalColumns: {},
    },
    {
      name: "payments",
      sql: `CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_number TEXT NOT NULL UNIQUE,
  reseller_id INTEGER NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  payment_date TEXT NOT NULL,
  payment_method TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'posted', 'reversed')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  posted_at TEXT,
  reversed_at TEXT,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id)
);`,
      requiredColumns: ["id", "document_number", "reseller_id", "amount", "payment_date", "status", "created_at", "updated_at"],
      optionalColumns: { payment_method: "TEXT", notes: "TEXT", posted_at: "TEXT", reversed_at: "TEXT" },
    },
    {
      name: "returns",
      sql: `CREATE TABLE IF NOT EXISTS returns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_number TEXT NOT NULL UNIQUE,
  reseller_id INTEGER NOT NULL,
  return_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'posted', 'reversed')),
  total_amount INTEGER NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  posted_at TEXT,
  reversed_at TEXT,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id)
);`,
      requiredColumns: ["id", "document_number", "reseller_id", "return_date", "status", "total_amount", "created_at", "updated_at"],
      optionalColumns: { notes: "TEXT", posted_at: "TEXT", reversed_at: "TEXT" },
    },
    {
      name: "return_items",
      sql: `CREATE TABLE IF NOT EXISTS return_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  return_id INTEGER NOT NULL,
  delivery_item_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (return_id) REFERENCES returns(id),
  FOREIGN KEY (delivery_item_id) REFERENCES delivery_items(id)
);`,
      requiredColumns: ["id", "return_id", "delivery_item_id", "quantity", "unit_price", "subtotal", "created_at"],
      optionalColumns: {},
    },
    {
      name: "account_transactions",
      sql: `CREATE TABLE IF NOT EXISTS account_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reseller_id INTEGER NOT NULL,
  transaction_date TEXT NOT NULL,
  transaction_type TEXT NOT NULL,
  reference_type TEXT NOT NULL,
  reference_id INTEGER NOT NULL,
  description TEXT,
  debit INTEGER NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit INTEGER NOT NULL DEFAULT 0 CHECK (credit >= 0),
  reversal_of INTEGER,
  created_at TEXT NOT NULL,
  CHECK (NOT (debit > 0 AND credit > 0)),
  CHECK (debit > 0 OR credit > 0),
  FOREIGN KEY (reseller_id) REFERENCES resellers(id),
  FOREIGN KEY (reversal_of) REFERENCES account_transactions(id)
);`,
      requiredColumns: ["id", "reseller_id", "transaction_date", "transaction_type", "reference_type", "reference_id", "debit", "credit", "reversal_of", "created_at"],
      optionalColumns: { description: "TEXT" },
    },
    {
      name: "settings",
      sql: `CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);`,
      requiredColumns: ["key", "value", "updated_at"],
      optionalColumns: {},
    },
    {
      name: "audit_logs",
      sql: `CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id INTEGER,
  details TEXT,
  created_at TEXT NOT NULL
);`,
      requiredColumns: ["id", "action", "entity_type", "entity_id", "created_at"],
      optionalColumns: { details: "TEXT" },
    },
    {
      name: "schema_migrations",
      sql: `CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);`,
      requiredColumns: ["version", "applied_at"],
      optionalColumns: {},
    },
  ],
  indexes: [
    {
      name: "idx_deliveries_reseller_date",
      sql: `CREATE INDEX IF NOT EXISTS idx_deliveries_reseller_date
  ON deliveries(reseller_id, document_date);`,
    },
    {
      name: "idx_delivery_items_delivery",
      sql: `CREATE INDEX IF NOT EXISTS idx_delivery_items_delivery
  ON delivery_items(delivery_id);`,
    },
    {
      name: "idx_payments_reseller_date",
      sql: `CREATE INDEX IF NOT EXISTS idx_payments_reseller_date
  ON payments(reseller_id, payment_date);`,
    },
    {
      name: "idx_returns_reseller_date",
      sql: `CREATE INDEX IF NOT EXISTS idx_returns_reseller_date
  ON returns(reseller_id, return_date);`,
    },
    {
      name: "idx_return_items_delivery_item",
      sql: `CREATE INDEX IF NOT EXISTS idx_return_items_delivery_item
  ON return_items(delivery_item_id);`,
    },
    {
      name: "idx_transactions_reseller_date",
      sql: `CREATE INDEX IF NOT EXISTS idx_transactions_reseller_date
  ON account_transactions(reseller_id, transaction_date);`,
    },
    {
      name: "idx_transactions_original_reference",
      sql: `CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_original_reference
  ON account_transactions(reference_type, reference_id)
  WHERE reversal_of IS NULL;`,
    },
    {
      name: "idx_audit_logs_entity",
      sql: `CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
  ON audit_logs(entity_type, entity_id);`,
    },
  ],
};
