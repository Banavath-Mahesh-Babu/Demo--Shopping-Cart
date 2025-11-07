import { openDb } from './lib/db.js';
import fs from 'fs';
import path from 'path';

(async () => {
    const db = await openDb(process.env.DATABASE_URL || './data.db');
    const rows = await db.all('SELECT id, name, image, price FROM products');
    const outDir = path.resolve('../frontend/public');
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    // build preview entries with status (LOCAL / OK / ERROR)
    const entries = [];
    for (const r of rows) {
        const src = r.image && r.image.trim() ? r.image : '/assets/placeholder.svg';
        let status = 'LOCAL';
        if (!src.startsWith('/')) {
            // attempt HEAD, fallback to GET for services that disallow HEAD
            try {
                let res = await fetch(src, { method: 'HEAD', redirect: 'follow' });
                if (res.status === 405) {
                    res = await fetch(src, { method: 'GET', redirect: 'follow' });
                }
                status = res.ok ? 'OK' : `ERR ${res.status}`;
            } catch (e) {
                status = `ERR ${e.message}`;
            }
        }
        const safeUrl = src.replace(/"/g, '%22');
        entries.push({ id: r.id, name: r.name, price: r.price, src, status, safeUrl });
    }
    const imgs = entries.map(e => {
        const badgeColor = e.status === 'LOCAL' ? '#2dd4bf' : (e.status === 'OK' ? '#34d399' : '#f97316');
        const badge = `<span style="display:inline-block;padding:4px 8px;border-radius:999px;background:${badgeColor};color:#07202a;font-weight:700;margin-left:8px;font-size:12px">${e.status}</span>`;
        return `<figure style="width:300px;margin:12px;text-align:center;color:#dbe7ff"><img src="${e.src}" alt="${e.name}" style="width:240px;height:240px;object-fit:cover;border-radius:8px;border:1px solid rgba(255,255,255,0.04)"><figcaption style="margin-top:8px;font-weight:700">${e.name} — ₹${e.price}${badge}</figcaption><div style="font-size:12px;color:#9fb0d9">ID: ${e.id}</div><div style="margin-top:6px;font-size:12px;word-break:break-all;color:#9fb0d9"><a href="${e.safeUrl}" target="_blank" rel="noreferrer noopener">${e.src}</a></div></figure>`
    }).join('\n');
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Product Image Preview</title>
  <style>body{background:#071025;color:#e6eef8;font-family:Inter,system-ui,Segoe UI,Roboto,Arial;padding:24px} .grid{display:flex;flex-wrap:wrap}</style>
</head>
<body>
  <h1>Product Image Preview</h1>
  <p>Open this page while the frontend dev server is running (e.g. http://localhost:5173/preview.html) to view local images.</p>
  <div class="grid">
    ${imgs}
  </div>
</body>
</html>`;
    const outPath = path.join(outDir, 'preview.html');
    fs.writeFileSync(outPath, html, 'utf8');
    console.log('Wrote preview to', outPath);
    process.exit(0);
})();
