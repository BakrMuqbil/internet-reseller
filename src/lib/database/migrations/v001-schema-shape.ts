import type { IndexShape, TableShape } from "./types";

// شكل مخطط الإصدار 1 كما تبلغه PRAGMA (والاختبارات تطابقه مع قاعدة الكود الأصلي).
export const V1_TABLES: Readonly<Record<string, TableShape>> = {
  "resellers": {
    "columns": {
      "id": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "name": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "contact_person": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "phone": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "address": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "notes": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "status": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": "'active'",
        "primaryKey": 0
      },
      "created_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "updated_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [],
    "uniques": [],
    "checks": [
      "statusin('active','inactive')"
    ],
    "autoIncrement": true
  },
  "card_categories": {
    "columns": {
      "id": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "name": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "face_value": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "wholesale_price": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "retail_price": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "description": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "status": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": "'active'",
        "primaryKey": 0
      },
      "created_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "updated_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [],
    "uniques": [],
    "checks": [
      "face_valueisnullorface_value>=0",
      "retail_priceisnullorretail_price>=0",
      "statusin('active','inactive')",
      "wholesale_price>=0"
    ],
    "autoIncrement": true
  },
  "deliveries": {
    "columns": {
      "id": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "document_number": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "reseller_id": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "document_date": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "status": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": "'draft'",
        "primaryKey": 0
      },
      "total_amount": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": "0",
        "primaryKey": 0
      },
      "notes": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "created_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "updated_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "posted_at": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "reversed_at": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [
      "reseller_id|resellers|id|NO ACTION|NO ACTION"
    ],
    "uniques": [
      "document_number"
    ],
    "checks": [
      "statusin('draft','posted','reversed')",
      "total_amount>=0"
    ],
    "autoIncrement": true
  },
  "delivery_items": {
    "columns": {
      "id": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "delivery_id": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "category_id": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "quantity": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "unit_price": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "subtotal": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "created_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [
      "category_id|card_categories|id|NO ACTION|NO ACTION",
      "delivery_id|deliveries|id|NO ACTION|NO ACTION"
    ],
    "uniques": [],
    "checks": [
      "quantity>0",
      "subtotal>=0",
      "unit_price>=0"
    ],
    "autoIncrement": true
  },
  "payments": {
    "columns": {
      "id": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "document_number": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "reseller_id": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "amount": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "payment_date": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "payment_method": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "notes": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "status": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": "'draft'",
        "primaryKey": 0
      },
      "created_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "updated_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "posted_at": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "reversed_at": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [
      "reseller_id|resellers|id|NO ACTION|NO ACTION"
    ],
    "uniques": [
      "document_number"
    ],
    "checks": [
      "amount>0",
      "statusin('draft','posted','reversed')"
    ],
    "autoIncrement": true
  },
  "returns": {
    "columns": {
      "id": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "document_number": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "reseller_id": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "return_date": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "status": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": "'draft'",
        "primaryKey": 0
      },
      "total_amount": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": "0",
        "primaryKey": 0
      },
      "notes": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "created_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "updated_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "posted_at": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "reversed_at": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [
      "reseller_id|resellers|id|NO ACTION|NO ACTION"
    ],
    "uniques": [
      "document_number"
    ],
    "checks": [
      "statusin('draft','posted','reversed')",
      "total_amount>=0"
    ],
    "autoIncrement": true
  },
  "return_items": {
    "columns": {
      "id": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "return_id": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "delivery_item_id": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "quantity": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "unit_price": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "subtotal": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "created_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [
      "delivery_item_id|delivery_items|id|NO ACTION|NO ACTION",
      "return_id|returns|id|NO ACTION|NO ACTION"
    ],
    "uniques": [],
    "checks": [
      "quantity>0",
      "subtotal>=0",
      "unit_price>=0"
    ],
    "autoIncrement": true
  },
  "account_transactions": {
    "columns": {
      "id": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "reseller_id": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "transaction_date": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "transaction_type": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "reference_type": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "reference_id": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "description": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "debit": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": "0",
        "primaryKey": 0
      },
      "credit": {
        "type": "INTEGER",
        "notNull": true,
        "defaultValue": "0",
        "primaryKey": 0
      },
      "reversal_of": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "created_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [
      "reseller_id|resellers|id|NO ACTION|NO ACTION",
      "reversal_of|account_transactions|id|NO ACTION|NO ACTION"
    ],
    "uniques": [
      "reference_type,reference_id"
    ],
    "checks": [
      "credit>=0",
      "debit>0orcredit>0",
      "debit>=0",
      "not(debit>0andcredit>0)"
    ],
    "autoIncrement": true
  },
  "settings": {
    "columns": {
      "key": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "value": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "updated_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [],
    "uniques": [],
    "checks": [],
    "autoIncrement": false
  },
  "audit_logs": {
    "columns": {
      "id": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "action": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "entity_type": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      },
      "entity_id": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "details": {
        "type": "TEXT",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 0
      },
      "created_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [],
    "uniques": [],
    "checks": [],
    "autoIncrement": true
  },
  "schema_migrations": {
    "columns": {
      "version": {
        "type": "INTEGER",
        "notNull": false,
        "defaultValue": null,
        "primaryKey": 1
      },
      "applied_at": {
        "type": "TEXT",
        "notNull": true,
        "defaultValue": null,
        "primaryKey": 0
      }
    },
    "foreignKeys": [],
    "uniques": [],
    "checks": [],
    "autoIncrement": false
  }
};

export const V1_INDEXES: Readonly<Record<string, IndexShape>> = {
  "idx_deliveries_reseller_date": {
    "table": "deliveries",
    "unique": false,
    "columns": "reseller_id,document_date",
    "where": ""
  },
  "idx_delivery_items_delivery": {
    "table": "delivery_items",
    "unique": false,
    "columns": "delivery_id",
    "where": ""
  },
  "idx_payments_reseller_date": {
    "table": "payments",
    "unique": false,
    "columns": "reseller_id,payment_date",
    "where": ""
  },
  "idx_returns_reseller_date": {
    "table": "returns",
    "unique": false,
    "columns": "reseller_id,return_date",
    "where": ""
  },
  "idx_return_items_delivery_item": {
    "table": "return_items",
    "unique": false,
    "columns": "delivery_item_id",
    "where": ""
  },
  "idx_transactions_reseller_date": {
    "table": "account_transactions",
    "unique": false,
    "columns": "reseller_id,transaction_date",
    "where": ""
  },
  "idx_transactions_original_reference": {
    "table": "account_transactions",
    "unique": true,
    "columns": "reference_type,reference_id",
    "where": "reversal_ofisnull"
  },
  "idx_audit_logs_entity": {
    "table": "audit_logs",
    "unique": false,
    "columns": "entity_type,entity_id",
    "where": ""
  }
};
