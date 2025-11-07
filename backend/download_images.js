import { openDb } from './lib/db.js';
import fs from 'fs';
import path from 'path';

const outDir = path.resolve('../frontend/public/assets');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

function slugify(name) {
    return (name || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function download(url) {
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`status ${res.status}`);
        const ct = res.headers.get('content-type') || '';
        let ext = 'jpg';
        if (ct.includes('png')) ext = 'png';
        else if (ct.includes('svg')) ext = 'svg';
        else if (ct.includes('webp')) ext = 'webp';
        const buf = await res.arrayBuffer();
        return { buf: Buffer.from(buf), ext };
    } catch (e) {
        throw e;
    }
}

(async () => {
    const db = await openDb(process.env.DATABASE_URL || './data.db');
    const rows = await db.all('SELECT id, name, image FROM products');
    for (const r of rows) {
        const url = r.image || '';
        if (!url || url.startsWith('/')) {
            console.log(`Skipping id=${r.id} name=${r.name} (local or empty)`);
            continue;
        }
        try {
            console.log(`Downloading id=${r.id} name=${r.name} from ${url}`);
            const { buf, ext } = await download(url);
            const filename = `${slugify(r.name)}-${r.id}.${ext}`;
            const outPath = path.join(outDir, filename);
            fs.writeFileSync(outPath, buf);
            const localPath = `/assets/${filename}`;
            await db.run('UPDATE products SET image = ? WHERE id = ?', localPath, r.id);
            console.log(`Saved ${outPath} -> updated DB to ${localPath}`);
        } catch (e) {
            console.error(`Failed to download id=${r.id} name=${r.name}: ${e.message}`);
        }
    }
    console.log('Done');
    process.exit(0);
})();
