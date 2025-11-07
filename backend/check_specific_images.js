import { openDb } from './lib/db.js'

const names = ['WACTCHES', 'SHIRTS', 'TOYS', 'WRIST BAND']

    ; (async () => {
        const db = await openDb(process.env.DATABASE_URL || './data.db')
        for (const name of names) {
            const row = await db.get('SELECT id,name,image FROM products WHERE UPPER(name)=UPPER(?)', name)
            if (!row) { console.log(name, 'not found'); continue }
            const url = row.image
            console.log(`\nChecking ${row.name} (id=${row.id}): ${url}`)
            if (!url || url.startsWith('/assets/')) { console.log('  -> local asset or missing'); continue }
            try {
                const res = await fetch(url, { method: 'HEAD' })
                console.log('  status=', res.status, 'content-type=', res.headers.get('content-type'))
                if (!res.ok) {
                    console.log('  HEAD not OK, trying GET')
                    const r2 = await fetch(url)
                    console.log('  GET status=', r2.status, 'content-type=', r2.headers.get('content-type'))
                }
            } catch (e) {
                console.log('  Fetch error:', e.message)
            }
        }
        process.exit(0)
    })().catch(e => { console.error(e); process.exit(1) })
