/**
 * Questwell Database — sql.js (pure JavaScript SQLite, no compilation needed)
 * Works on Windows, Mac, Linux without any build tools.
 */
import initSqlJs, { Database as SqlJsDatabase } from "sql.js";
import path from "path";
import fs from "fs";

const DB_DIR  = process.env.DB_PATH ?? path.join(__dirname, "../../data");
const DB_FILE = path.join(DB_DIR, "arise.db");

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

// sql.js is async to initialise — we export a promise that resolves to the db
let _db: SqlJsInstance;

interface SqlJsInstance {
  run(sql: string, params?: any[]): void;
  exec(sql: string): any[];
  prepare(sql: string): SqlJsStatement;
  close(): void;
}

interface SqlJsStatement {
  run(params?: any[]): void;
  get(params?: any[]): any;
  all(params?: any[]): any[];
  free(): void;
}

// Wrap sql.js in a better-sqlite3-compatible synchronous API
class DB {
  private _db: any;

  constructor(sqlDb: any) { this._db = sqlDb; }

  exec(sql: string) { this._db.run(sql); this._save(); }
  pragma(p: string) { this._db.run(`PRAGMA ${p}`); }

  prepare(sql: string) {
    const self = this;
    const stmt = this._db.prepare(sql);
    return {
      run:  (...args: any[]) => {
        const params = args.flat();
        stmt.run(params); stmt.reset(); self._save();
      },
      get:  (...args: any[]) => {
        const params = args.flat();
        stmt.bind(params);
        const row = stmt.step() ? stmt.getAsObject() : undefined;
        stmt.reset();
        return row;
      },
      all:  (...args: any[]) => {
        const params = args.flat();
        const results: any[] = [];
        stmt.bind(params);
        while (stmt.step()) results.push(stmt.getAsObject());
        stmt.reset();
        return results;
      },
      free: () => stmt.free(),
    };
  }

  _save() {
    const data = this._db.export();
    fs.writeFileSync(DB_FILE, Buffer.from(data));
  }
}

// Singleton — loaded synchronously using initSqlJs at startup
let dbInstance: DB;

export function getDb(): DB {
  if (!dbInstance) throw new Error("DB not initialised — await initDb() first");
  return dbInstance;
}

export async function initDb(): Promise<DB> {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs();
  let sqlDb: any;

  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    sqlDb = new SQL.Database(fileBuffer);
  } else {
    sqlDb = new SQL.Database();
  }

  dbInstance = new DB(sqlDb);

  // Schema
  dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS progress_backups (
      user_id TEXT PRIMARY KEY REFERENCES users(id),
      payload TEXT NOT NULL,
      saved_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      email         TEXT UNIQUE NOT NULL,
      display_name  TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      player_class  TEXT DEFAULT 'Unawakened',
      aura_level    INTEGER DEFAULT 0,
      xp            INTEGER DEFAULT 0,
      created_at    INTEGER DEFAULT (strftime('%s','now'))
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id),
      token_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      used       INTEGER DEFAULT 0,
      created_at INTEGER DEFAULT (strftime('%s','now'))
    );

    CREATE TABLE IF NOT EXISTS friendships (
      id         TEXT PRIMARY KEY,
      from_id    TEXT NOT NULL REFERENCES users(id),
      to_id      TEXT NOT NULL REFERENCES users(id),
      status     TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER DEFAULT (strftime('%s','now'))
    );

    CREATE TABLE IF NOT EXISTS shared_items (
      id         TEXT PRIMARY KEY,
      from_id    TEXT NOT NULL REFERENCES users(id),
      to_id      TEXT NOT NULL REFERENCES users(id),
      type       TEXT NOT NULL,
      title      TEXT NOT NULL,
      body       TEXT,
      message    TEXT,
      seen       INTEGER DEFAULT 0,
      created_at INTEGER DEFAULT (strftime('%s','now'))
    );
  `);

  // Save initial schema
  dbInstance._save();
  console.log(`[DB] Ready: ${DB_FILE}`);
  return dbInstance;
}

// Default export for use in routes — call getDb() after initDb() resolves
export default { prepare: (sql: string) => getDb().prepare(sql), exec: (sql: string) => getDb().exec(sql) };
