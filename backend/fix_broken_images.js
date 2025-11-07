import { openDb } from './lib/db.js';

function slugify(name) {
    return (name || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

(async () => {
    const db = await openDb(process.env.DATABASE_URL || './data.db');
    const rows = await db.all('SELECT id, name, image FROM products');
    for (const r of rows) {
        const url = r.image || '';
        if (!url || url.startsWith('/')) continue; // skip empty/local
        let ok = false;
        try {
            const res = await fetch(url, { method: 'GET' });
            ok = res.ok;
        } catch (e) {
            ok = false;
        }
        if (!ok) {
            const newUrl = `https://picsum.photos/seed/${encodeURIComponent(slugify(r.name))}/400/400`;
            await db.run('UPDATE products SET image = ? WHERE id = ?', newUrl, r.id);
            console.log(`Updated id=${r.id} name=${r.name} -> ${newUrl}`);
        } else {
            console.log(`OK id=${r.id} name=${r.name}`);
        }
    }
    console.log('Done');
    process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
