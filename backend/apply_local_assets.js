import { openDb } from './lib/db.js'

(async () => {
    const db = await openDb(process.env.DATABASE_URL || './data.db')
    const map = {
        'TOYS': '/assets/toys-71244.jpg',
        'SHIRTS': '/assets/shirts-18080.jpg',
        'WRIST BAND': '/assets/wrist-band-30245.jpg',
        'WACTCHES': '/assets/wactches-50116.jpg'
    }
    let updated = 0
    for (const [name, path] of Object.entries(map)) {
        const r = await db.run('UPDATE products SET image = ? WHERE UPPER(name) = UPPER(?)', path, name)
        if (r && r.changes) updated += r.changes
        console.log(`Set ${name} -> ${path}`)
    }
    console.log('Done. Updated rows:', updated)
    process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
