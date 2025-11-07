import { openDb } from './lib/db.js';

(async () => {
    const db = await openDb(process.env.DATABASE_URL || './data.db');
    const map = {
        'WRIST BAND': '/assets/pulse-cap.svg',
        'SHOES': '/assets/glow-sneakers.svg',
        'SHIRTS': '/assets/ripple-hoodie.svg',
        'PANTS': '/assets/wave-socks.svg',
        'WACTCHES': '/assets/orbit-watch.svg',
        'BELTS': '/assets/neo-belt.svg',
        'TOYS': '/assets/flux-backpack.svg',
        'T-SHIRTS': '/assets/vibe-tee.svg',
        'SUNGLASSES': '/assets/lumen-sunglasses.svg',
        'SHORTS': '/assets/echo-mug.svg',
    };

    for (const [name, img] of Object.entries(map)) {
        const r = await db.run('UPDATE products SET image = ? WHERE name = ?', img, name);
        console.log(`Updated name=${name} -> ${img}`);
    }
    console.log('Done');
    process.exit(0);
})();
