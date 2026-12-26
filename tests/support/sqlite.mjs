// محاكاة لواجهة الإضافة فوق SQLite حقيقي (node:sqlite). ليست Android ولا jeep-sqlite.
import { DatabaseSync } from "node:sqlite";

export const CapacitorSQLite = {};

export class Conn {
  constructor(file) {
    this.file = file;
    this.db = null;
    this.tx = false;
  }
  async open() {
    this.db ??= new DatabaseSync(this.file);
    this.db.exec("PRAGMA foreign_keys=ON");
  }
  close() {
    this.db?.close();
    this.db = null;
    this.tx = false;
  }
  async query(sql, values = []) {
    return { values: this.db.prepare(sql).all(...values).map((row) => ({ ...row })) };
  }
  async execute(sql, transaction = true) {
    return this.#wrap(transaction, () => this.db.exec(sql));
  }
  async run(sql, values = [], transaction = true) {
    return this.#wrap(transaction, () => this.db.prepare(sql).run(...values));
  }
  #wrap(transaction, work) {
    const own = transaction && !this.tx;
    if (own) this.db.exec("BEGIN");
    try {
      work();
      if (own) this.db.exec("COMMIT");
    } catch (error) {
      if (own) this.db.exec("ROLLBACK");
      throw error;
    }
    return { changes: { changes: 0 } };
  }
  async beginTransaction() {
    this.db.exec("BEGIN");
    this.tx = true;
  }
  async commitTransaction() {
    this.db.exec("COMMIT");
    this.tx = false;
  }
  async rollbackTransaction() {
    this.db.exec("ROLLBACK");
    this.tx = false;
  }
  async isTransactionActive() {
    return { result: this.tx };
  }
  async executeTransaction(tasks) {
    await this.beginTransaction();
    try {
      for (const task of tasks) {
        if (task.values?.length) await this.run(task.statement, task.values, false);
        else await this.execute(task.statement, false);
      }
      await this.commitTransaction();
    } catch (error) {
      await this.rollbackTransaction();
      throw error;
    }
  }
}

export class SQLiteConnection {
  map = new Map();
  async initWebStore() {}
  async saveToStore() {}
  async checkConnectionsConsistency() {
    return { result: true };
  }
  async isConnection(name) {
    return { result: this.map.has(name) };
  }
  async retrieveConnection(name) {
    return this.map.get(name);
  }
  async createConnection(name) {
    const connection = new Conn(process.env.DBFILE);
    this.map.set(name, connection);
    return connection;
  }
  async closeConnection(name) {
    this.map.get(name)?.close();
    this.map.delete(name);
  }
}
