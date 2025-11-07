import { openDb } from './lib/db.js'

(async () => {
    const db = await openDb(process.env.DATABASE_URL || './data.db')
    const images = {
        'toys': 'https://fantasticcleaners.com.au/blog/wp-content/uploads/2024/09/How-to-Clean-and-Disinfect-Childrens-Toys.jpg',
        'shirts': 'https://johnellies.in/cdn/shop/files/259MS_PWhite.jpg?v=1708150285',
        'pants': 'https://www.versace.com/dw/image/v2/BGWN_PRD/on/demandware.static/-/Sites-ver-master-catalog/default/dwf5f65e02/original/90_E75GAA101-EN0136_E899_10_Piece~Number~Pants--Versace-online-store_1_0.jpg?sw=850&q=85&strip=true',
        'shorts': 'https://in.lining.studio/cdn/shop/files/1_f329c57442.jpg?v=1749899153&width=650',
        't-shirts': 'https://i.pinimg.com/736x/10/b3/ff/10b3fff25efcf94ea43255f8f4142108.jpg',
        'shoes': 'https://bugattishoes.in/cdn/shop/files/318-AIS01-1100-4000_0343b8b7-ccd5-46ef-aed1-5592fada0b9e.jpg?crop=center&height=1080&v=1746781955&width=1080',
        'sunglasses': 'https://www.summersunglass.in/cdn/shop/files/IMG-20190706-WA0010.jpg?v=1717506022',
        'watches': 'https://watchdoctors.co.uk/wp-content/uploads/elementor/thumbs/H-Samuel-H-qtw6h82w78y9srrrdypzwwbb6dn2kw0eg9ky2gesjk.pngh',
        'belts': 'https://www.lacoste.in/media/catalog/product/r/c/rc4086_000_24.jpg',
        'wrist band': 'https://zivom.com/products/stainless-steel-rubber-silver-black-id-wrist-band-bracelet-for-men'
    }

    let updated = 0
    for (const [key, url] of Object.entries(images)) {
        const res = await db.run('UPDATE products SET image = ? WHERE UPPER(name) = UPPER(?)', url, key)
        // res.changes may be undefined depending on sqlite wrapper, so run a check
        if (res && res.changes) updated += res.changes
    }

    console.log(`Applied mapping for ${Object.keys(images).length} names, updated rows: ${updated}`)
    process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
