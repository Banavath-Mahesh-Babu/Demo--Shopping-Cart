import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { openDb, initDb } from './lib/db.js';

const app = express();
const PORT = process.env.PORT || 4000;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

app.use(cors({ origin: ALLOWED_ORIGIN, credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// DB ready
let db;
const ready = (async () => {
  db = await openDb(process.env.DATABASE_URL || './data.db');
  await initDb(db);
})();

// PRODUCTS
app.get('/api/products', async (req, res) => {
  try {
    await ready;
    const rows = await db.all('SELECT id, name, price, image FROM products');
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// CART helpers
const MOCK_USER_ID = 1;

// GET cart
app.get('/api/cart', async (req, res) => {
  try {
    await ready;
    const items = await db.all(`
      SELECT c.id, c.product_id as productId, p.name, p.price, p.image, c.qty,
             (p.price * c.qty) as lineTotal
      FROM cart c
      JOIN products p ON p.id = c.product_id
      WHERE c.user_id = ?
      ORDER BY c.id DESC
    `, [MOCK_USER_ID]);

    const total = items.reduce((sum, it) => sum + it.lineTotal, 0);
    res.json({ items, total });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// ADD to cart
app.post('/api/cart', async (req, res) => {
  try {
    await ready;
    const { productId, qty } = req.body || {};
    if (!productId || !Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ error: 'productId and positive integer qty required' });
    }

    // ensure product exists
    const product = await db.get('SELECT id FROM products WHERE id = ?', [productId]);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    // upsert behavior: if exists, update qty
    const existing = await db.get('SELECT id, qty FROM cart WHERE user_id = ? AND product_id = ?', [MOCK_USER_ID, productId]);
    if (existing) {
      const newQty = existing.qty + qty;
      await db.run('UPDATE cart SET qty = ? WHERE id = ?', [newQty, existing.id]);
      const updated = await db.get('SELECT * FROM cart WHERE id = ?', [existing.id]);
      return res.status(200).json({ id: updated.id, productId, qty: updated.qty });
    } else {
      const result = await db.run('INSERT INTO cart (user_id, product_id, qty) VALUES (?, ?, ?)', [MOCK_USER_ID, productId, qty]);
      return res.status(201).json({ id: result.lastID, productId, qty });
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to add to cart' });
  }
});

// UPDATE qty
app.put('/api/cart/:id', async (req, res) => {
  try {
    await ready;
    const { id } = req.params;
    const { qty } = req.body || {};
    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Positive integer qty required' });
    }
    const row = await db.get('SELECT * FROM cart WHERE id = ? AND user_id = ?', [id, MOCK_USER_ID]);
    if (!row) return res.status(404).json({ error: 'Cart item not found' });

    await db.run('UPDATE cart SET qty = ? WHERE id = ?', [qty, id]);
    res.json({ id: Number(id), productId: row.product_id, qty });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to update cart item' });
  }
});

// DELETE item
app.delete('/api/cart/:id', async (req, res) => {
  try {
    await ready;
    const { id } = req.params;
    const row = await db.get('SELECT id FROM cart WHERE id = ? AND user_id = ?', [id, MOCK_USER_ID]);
    if (!row) return res.status(404).json({ error: 'Cart item not found' });
    await db.run('DELETE FROM cart WHERE id = ?', [id]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to remove cart item' });
  }
});

// CHECKOUT
app.post('/api/checkout', async (req, res) => {
  try {
    await ready;
    const { name, email, cartItems } = req.body || {};
    if (!name || !email) return res.status(400).json({ error: 'name and email required' });

    let items = [];
    let total = 0;
    let clearCart = false;

    if (Array.isArray(cartItems) && cartItems.length > 0) {
      // Client provided cart items (expects [{productId, qty}, ...])
      for (const ci of cartItems) {
        const { productId, qty } = ci || {};
        if (!productId || !Number.isInteger(qty) || qty <= 0) {
          return res.status(400).json({ error: 'cartItems must be array of { productId, qty>0 }' });
        }
        const p = await db.get('SELECT id, name, price FROM products WHERE id = ?', [productId]);
        if (!p) return res.status(400).json({ error: `Product not found: ${productId}` });
        const lineTotal = p.price * qty;
        items.push({ productId: p.id, name: p.name, price: p.price, qty, lineTotal });
        total += lineTotal;
      }
      // do not clear server cart when client supplies cartItems
      clearCart = false;
    } else {
      // Use server-side persisted cart for the mock user
      items = await db.all(`
        SELECT c.id, c.product_id as productId, p.name, p.price, c.qty,
               (p.price * c.qty) as lineTotal
        FROM cart c
        JOIN products p ON p.id = c.product_id
        WHERE c.user_id = ?
      `, [MOCK_USER_ID]);
      total = items.reduce((sum, it) => sum + it.lineTotal, 0);
      clearCart = true;
    }

    const ts = new Date().toISOString();
    const result = await db.run('INSERT INTO receipts (user_id, name, email, total, created_at) VALUES (?, ?, ?, ?, ?)', [MOCK_USER_ID, name, email, total, ts]);
    const receiptId = result.lastID;

    if (clearCart) {
      await db.run('DELETE FROM cart WHERE user_id = ?', [MOCK_USER_ID]);
    }

    res.json({ receiptId, total, timestamp: ts, name, email, items });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to checkout' });
  }
});

// Global 404
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
