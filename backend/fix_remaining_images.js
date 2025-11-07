import { openDb } from './lib/db.js'

(async () => {
    const db = await openDb(process.env.DATABASE_URL || './data.db')
    const rows = await db.all('SELECT id, name, image FROM products')
    let changed = 0
    for (const r of rows) {
        const img = r.image || ''
        if (!img.startsWith('/assets/')) {
            await db.run('UPDATE products SET image = ? WHERE id = ?', '/assets/placeholder.svg', r.id)
            console.log(`Set placeholder for id=${r.id} name=${r.name}`)
            changed++
        }
    }
    console.log(`Done. Updated ${changed} rows.`)
    process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
