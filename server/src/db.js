import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';
import { config } from './config.js';

// ============================================================
//  SQLite data layer
//  ------------------------------------------------------------
//  This project was specced for MySQL, but to run with zero
//  external services we use Node's built-in SQLite engine.
//
//  The exported `pool` mimics the small slice of the mysql2
//  Promise API the app actually uses — `pool.query(sql, params)`
//  resolving to `[rowsOrResult]` — so NONE of the controllers,
//  routes or auth code had to change. To move back to MySQL,
//  swap this file for the mysql2 pool again.
// ============================================================

const DATA_DIR = config.dataDir;
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'xtreme.db');
const db = new DatabaseSync(DB_PATH);

// Enforce foreign keys / sane defaults.
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Create the schema if it doesn't exist yet (SQLite-flavoured equivalent
// of schema.sql — TEXT for the category instead of MySQL's ENUM, with a
// CHECK constraint to enforce the same allowed values).
db.exec(`
  -- category is validated at the app layer (see config.js CATEGORIES), so we
  -- don't bake an ENUM/CHECK into the table — adding a new category needs no
  -- DB migration.
  CREATE TABLE IF NOT EXISTS products (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    description TEXT,
    price       REAL NOT NULL DEFAULT 0,
    category    TEXT NOT NULL,
    image_url   TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

  CREATE TABLE IF NOT EXISTS admins (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Registered shoppers (separate from the privileged admins table).
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- A user's saved "build" (cart). One row per product per user; quantity
  -- tracks how many. Rows are removed automatically if the user or the
  -- product is deleted (foreign keys are enabled above).
  CREATE TABLE IF NOT EXISTS build_items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    product_id  INTEGER NOT NULL,
    quantity    INTEGER NOT NULL DEFAULT 1,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (user_id, product_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
  );

  -- A placed order, with a snapshot of shipping details and the total.
  CREATE TABLE IF NOT EXISTS orders (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    full_name   TEXT NOT NULL,
    email       TEXT NOT NULL,
    address     TEXT NOT NULL,
    city        TEXT NOT NULL,
    postal_code TEXT,
    country     TEXT NOT NULL,
    phone       TEXT,
    total       REAL NOT NULL,
    status      TEXT NOT NULL DEFAULT 'pending',
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- Line items for an order. Product name/price are snapshotted so the order
  -- history stays accurate even if the product later changes or is removed.
  CREATE TABLE IF NOT EXISTS order_items (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id     INTEGER NOT NULL,
    product_id   INTEGER,
    product_name TEXT NOT NULL,
    price        REAL NOT NULL,
    quantity     INTEGER NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
  );

  CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
  CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
`);

// ─── Migration ───────────────────────────────────────────
// Earlier versions created `products` with a CHECK constraint that hard-coded
// the allowed categories. Rebuild the table without it so newly-added
// categories (e.g. 'storage') are accepted. Runs once; no-op afterwards.
(function migrateDropCategoryCheck() {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='products'")
    .get();
  if (!row || !/CHECK/i.test(row.sql)) return; // already migrated / fresh DB

  db.exec('PRAGMA foreign_keys = OFF;');
  db.exec('BEGIN;');
  try {
    db.exec(`
      CREATE TABLE products_new (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        name        TEXT NOT NULL,
        description TEXT,
        price       REAL NOT NULL DEFAULT 0,
        category    TEXT NOT NULL,
        image_url   TEXT,
        created_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO products_new (id, name, description, price, category, image_url, created_at)
        SELECT id, name, description, price, category, image_url, created_at FROM products;
      DROP TABLE products;
      ALTER TABLE products_new RENAME TO products;
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    `);
    db.exec('COMMIT;');
    console.log('✓ Migrated products table (removed category CHECK constraint).');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  } finally {
    db.exec('PRAGMA foreign_keys = ON;');
  }
})();

// Decide whether a statement returns rows.
function isRead(sql) {
  const head = sql.trimStart().slice(0, 6).toUpperCase();
  return head.startsWith('SELECT') || head.startsWith('PRAGMA') || head.startsWith('WITH');
}

// A mysql2-shaped pool. `query` always returns a Promise resolving to a
// `[payload]` tuple so existing `const [rows] = await pool.query(...)`
// and `const [result] = await pool.query(...)` destructuring keeps working.
export const pool = {
  async query(sql, params = []) {
    const stmt = db.prepare(sql);
    const args = Array.isArray(params) ? params : [params];

    if (isRead(sql)) {
      return [stmt.all(...args)];
    }

    const info = stmt.run(...args);
    return [
      {
        insertId: Number(info.lastInsertRowid),
        affectedRows: Number(info.changes),
      },
    ];
  },

  // Allow callers to close the DB (used by the seed scripts).
  async end() {
    db.close();
  },
};

// Verify the database is usable at startup.
export async function assertDbConnection() {
  await pool.query('SELECT 1');
  console.log(`✓ Connected to SQLite database at ${DB_PATH}`);
}
