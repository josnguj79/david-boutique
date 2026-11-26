const { createClient } = require('@libsql/client');

const db = createClient({
  url: process.env.TURSO_DATABASE_URL || process.env.TURSO_LOCAL_URL || 'http://127.0.0.1:8080',
  authToken: process.env.TURSO_AUTH_TOKEN || undefined
});

async function initDatabase() {
  await db.batch(
    [
      `CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_ref TEXT UNIQUE NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        delivery_address TEXT NOT NULL,
        payment_method TEXT DEFAULT 'mpesa',
        currency TEXT DEFAULT 'KES',
        total_kes INTEGER NOT NULL,
        status TEXT DEFAULT 'RECEIVED',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_ref TEXT NOT NULL,
        product_id INTEGER DEFAULT 0,
        product_name TEXT NOT NULL,
        size TEXT DEFAULT '',
        qty INTEGER DEFAULT 1,
        price_kes INTEGER NOT NULL
      )`
    ],
    'write'
  );
  console.log('Turso database initialized.');
}

module.exports = { db, initDatabase };