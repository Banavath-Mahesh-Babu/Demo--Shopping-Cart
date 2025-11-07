import { openDb } from './lib/db.js'

(async () => {
    const db = await openDb(process.env.DATABASE_URL || './data.db')
    const row = await db.get("SELECT id, name, image FROM products WHERE UPPER(name)=UPPER(?)", 'WRIST BAND')
    if (!row) { console.error('WRIST BAND not found'); process.exit(1) }
    const url = row.image
    console.log('Current WRIST BAND image value:', url)
    if (!url || url.startsWith('/assets/')) { console.log('Already local or empty'); process.exit(0) }

    try {
        const res = await fetch(url)
        const text = await res.text()
        // look for og:image or twitter:image
        const og = text.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/i)
        const tw = text.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["'][^>]*>/i)
        let imageUrl = (og && og[1]) || (tw && tw[1])
        if (imageUrl) {
            console.log('Found og/twitter image:', imageUrl)
            await db.run('UPDATE products SET image = ? WHERE id = ?', imageUrl, row.id)
            console.log('Updated DB to direct image URL for WRIST BAND')
            process.exit(0)
        }
        // fallback: try to find first <img src="...">
        const img = text.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i)
        if (img && img[1]) {
            let src = img[1]
            // make absolute if necessary
            if (src.startsWith('//')) src = 'https:' + src
            if (src.startsWith('/')) {
                const base = new URL(url).origin
                src = base + src
            }
            console.log('Found first <img> src:', src)
            await db.run('UPDATE products SET image = ? WHERE id = ?', src, row.id)
            console.log('Updated DB to first image src for WRIST BAND')
            process.exit(0)
        }

        console.log('No direct image found on product page; leaving as-is.')
        process.exit(0)
    } catch (e) {
        console.error('Error fetching product page:', e.message)
        process.exit(1)
    }
})().catch(e => { console.error(e); process.exit(1) })
