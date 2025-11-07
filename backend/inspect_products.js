#!/usr/bin/env node
import { openDb } from './lib/db.js';

(async () => {
    try {
        const db = await openDb(process.env.DATABASE_URL || './data.db');
        const rows = await db.all('SELECT id, name, price, image FROM products');
        console.table(rows);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
})();
