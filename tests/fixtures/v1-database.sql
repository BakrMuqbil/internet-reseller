CREATE TABLE resellers (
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
);
CREATE TABLE card_categories (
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
);
CREATE TABLE deliveries (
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
);
CREATE TABLE delivery_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  delivery_id INTEGER NOT NULL,
  category_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id),
  FOREIGN KEY (category_id) REFERENCES card_categories(id)
);
CREATE TABLE payments (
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
);
CREATE TABLE returns (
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
);
CREATE TABLE return_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  return_id INTEGER NOT NULL,
  delivery_item_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (return_id) REFERENCES returns(id),
  FOREIGN KEY (delivery_item_id) REFERENCES delivery_items(id)
);
CREATE TABLE account_transactions (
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
);
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id INTEGER,
  details TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);
CREATE INDEX idx_deliveries_reseller_date
  ON deliveries(reseller_id, document_date);
CREATE INDEX idx_delivery_items_delivery
  ON delivery_items(delivery_id);
CREATE INDEX idx_payments_reseller_date
  ON payments(reseller_id, payment_date);
CREATE INDEX idx_returns_reseller_date
  ON returns(reseller_id, return_date);
CREATE INDEX idx_return_items_delivery_item
  ON return_items(delivery_item_id);
CREATE INDEX idx_transactions_reseller_date
  ON account_transactions(reseller_id, transaction_date);
CREATE UNIQUE INDEX idx_transactions_original_reference
  ON account_transactions(reference_type, reference_id)
  WHERE reversal_of IS NULL;
CREATE INDEX idx_audit_logs_entity
  ON audit_logs(entity_type, entity_id);
INSERT INTO resellers (id,name,contact_person,phone,address,notes,status,created_at,updated_at) VALUES (1,'نقطة أ',NULL,NULL,NULL,NULL,'active','2026-12-24T01:06:16.426Z','2026-12-24T01:06:16.426Z');
INSERT INTO card_categories (id,name,face_value,wholesale_price,retail_price,description,status,created_at,updated_at) VALUES (1,'فئة 100',NULL,90,NULL,NULL,'active','2026-12-24T01:06:16.427Z','2026-12-24T01:06:16.427Z');
INSERT INTO deliveries (id,document_number,reseller_id,document_date,status,total_amount,notes,created_at,updated_at,posted_at,reversed_at) VALUES (1,'DL-20261224010616',1,'2026-12-01','posted',900,NULL,'2026-12-24T01:06:16.428Z','2026-12-24T01:06:16.428Z','2026-12-24T01:06:16.428Z',NULL);
INSERT INTO delivery_items (id,delivery_id,category_id,quantity,unit_price,subtotal,created_at) VALUES (1,1,1,10,90,900,'2026-12-24T01:06:16.428Z');
INSERT INTO payments (id,document_number,reseller_id,amount,payment_date,payment_method,notes,status,created_at,updated_at,posted_at,reversed_at) VALUES (1,'PY-20261224010616',1,300,'2026-12-02',NULL,NULL,'posted','2026-12-24T01:06:16.429Z','2026-12-24T01:06:16.429Z','2026-12-24T01:06:16.429Z',NULL);
INSERT INTO account_transactions (id,reseller_id,transaction_date,transaction_type,reference_type,reference_id,description,debit,credit,reversal_of,created_at) VALUES (1,1,'2026-12-24','opening_balance','opening_balance',1,'رصيد افتتاحي مدين',500,0,NULL,'2026-12-24T01:06:16.426Z');
INSERT INTO account_transactions (id,reseller_id,transaction_date,transaction_type,reference_type,reference_id,description,debit,credit,reversal_of,created_at) VALUES (2,1,'2026-12-01','delivery','delivery',1,'سند تسليم رقم DL-20261224010616',900,0,NULL,'2026-12-24T01:06:16.428Z');
INSERT INTO account_transactions (id,reseller_id,transaction_date,transaction_type,reference_type,reference_id,description,debit,credit,reversal_of,created_at) VALUES (3,1,'2026-12-02','payment','payment',1,'سند تحصيل رقم PY-20261224010616',0,300,NULL,'2026-12-24T01:06:16.429Z');
INSERT INTO settings (key,value,updated_at) VALUES ('business_name','متجر, (تجريبي)','2026-12-01');
INSERT INTO audit_logs (id,action,entity_type,entity_id,details,created_at) VALUES (1,'create_and_post','delivery',1,'{"document_number":"DL-20261224010616","reseller_id":1,"total_amount":900,"items_count":1}','2026-12-24T01:06:16.428Z');
INSERT INTO audit_logs (id,action,entity_type,entity_id,details,created_at) VALUES (2,'create_and_post','payment',1,'{"document_number":"PY-20261224010616","reseller_id":1,"amount":300,"payment_method":null}','2026-12-24T01:06:16.429Z');
INSERT INTO audit_logs (id,action,entity_type,entity_id,details,created_at) VALUES (3,'update','settings',NULL,'{"a":"b,c"}','2026-12-01');
INSERT INTO schema_migrations (version,applied_at) VALUES (1,'2026-12-24T01:06:16.422Z');
