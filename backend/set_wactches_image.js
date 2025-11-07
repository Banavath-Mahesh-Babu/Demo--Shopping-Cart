import { openDb } from './lib/db.js'

(async () => {
    const db = await openDb(process.env.DATABASE_URL || './data.db')
    const url = 'https://watchdoctors.co.uk/wp-content/uploads/elementor/thumbs/H-Samuel-H-qtw6h82w78y9srrrdypzwwbb6dn2kw0eg9ky2gesjk.png'
    const res = await db.run('UPDATE products SET image = ? WHERE UPPER(name) = UPPER(?)', url, 'WACTCHES')
    console.log('Updated WACTCHES ->', url, ' result:', res)
    process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
