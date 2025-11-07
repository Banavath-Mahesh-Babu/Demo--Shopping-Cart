import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

export async function openDb(filename = './data.db') {
  const db = await open({
    filename,
    driver: sqlite3.Database
  });
  return db;
}

export async function initDb(db) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      image TEXT
    );
    CREATE TABLE IF NOT EXISTS cart (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      qty INTEGER NOT NULL CHECK(qty > 0),
      FOREIGN KEY(product_id) REFERENCES products(id)
    );
    -- ensure a user can't have duplicate rows for the same product
    CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_user_product ON cart(user_id, product_id);
    CREATE TABLE IF NOT EXISTS receipts (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL,
      name TEXT,
      email TEXT,
      total REAL NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}
