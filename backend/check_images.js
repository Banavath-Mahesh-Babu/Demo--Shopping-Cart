import { openDb } from './lib/db.js';

async function check() {
    const db = await openDb(process.env.DATABASE_URL || './data.db');
    const rows = await db.all('SELECT id, name, image FROM products');
    console.log('Found', rows.length, 'products');
    for (const r of rows) {
        const url = r.image || '';
        if (!url) {
            console.log(`${r.id}\t${r.name}\t[NO IMAGE]`);
            continue;
        }
        if (url.startsWith('/')) {
            console.log(`${r.id}\t${r.name}\t${url}\t[LOCAL]`);
            continue;
        }
        try {
            const res = await fetch(url, { method: 'HEAD' });
            console.log(`${r.id}\t${r.name}\t${url}\t${res.status} ${res.statusText}`);
        } catch (e) {
            console.log(`${r.id}\t${r.name}\t${url}\tERROR: ${e.message}`);
        }
    }
    process.exit(0);
}

check().catch(e => { console.error(e); process.exit(1); });
