import { openDb } from './lib/db.js';

(async () => {
    const db = await openDb(process.env.DATABASE_URL || './data.db');
    const newUrl = 'https://picsum.photos/seed/wristband/400/400';
    await db.run("UPDATE products SET image = ? WHERE UPPER(name) LIKE '%WRIST%';", newUrl);
    const row = await db.get("SELECT id, name, image FROM products WHERE UPPER(name) LIKE '%WRIST%';");
    console.log('Updated row:');
    console.log(row);
    process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
