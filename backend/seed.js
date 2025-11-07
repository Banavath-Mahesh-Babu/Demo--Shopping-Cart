import { openDb, initDb } from './lib/db.js';

const sample = [
  { name: 'TOYS', price: 499, image: 'https://fantasticcleaners.com.au/blog/wp-content/uploads/2024/09/How-to-Clean-and-Disinfect-Childrens-Toys.jpg' },
  { name: 'SHIRTS', price: 1499, image: 'https://example.com/shirts.jpg' },
  { name: 'PANTS', price: 2999 },
  { name: 'SHORTS', price: 399 },
  { name: 'T-SHIRTS', price: 1999 },
  { name: 'SHOES', price: 199 },
  { name: 'SUNGLASSES', price: 899 },
  { name: 'WACTCHES', price: 3499 },
  { name: 'BELTS', price: 599 },
  { name: 'WRIST BAND', price: 249 }
];

function generateUniqueIds(count, min = 10000, max = 99999) {
  const set = new Set();
  while (set.size < count) {
    const id = Math.floor(Math.random() * (max - min + 1)) + min;
    set.add(id);
  }
  return Array.from(set);
}

(async () => {
  const db = await openDb(process.env.DATABASE_URL || './data.db');
  await initDb(db);
  await db.exec('DELETE FROM products');
  const ids = generateUniqueIds(sample.length);
  const stmt = await db.prepare('INSERT INTO products (id, name, price, image) VALUES (?, ?, ?, ?)');
  for (let i = 0; i < sample.length; i++) {
    const p = sample[i];
    const id = ids[i];
    // pick curated images from different sources based on product name (case-insensitive)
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
      'wrist band': 'https://www.google.com/url?sa=i&url=https%3A%2F%2Fzivom.com%2Fproducts%2Fstainless-steel-rubber-silver-black-id-wrist-band-bracelet-for-men%3Fsrsltid%3DAfmBOoo0raeVUpNP9lNHdU9TGDaEm0rHSrFidrY2kuXjPx4qZhWNRcjf&psig=AOvVaw0A8N73mPyCayWCj8wFaksJ&ust=1762519072987000&source=images&cd=vfe&opi=89978449&ved=0CBUQjRxqFwoTCPD48KnF3ZADFQAAAAAdAAAAABAE'
    };
    const key = (p.name || '').toLowerCase().trim();
    // prefer explicit image set in the sample entry, then the curated mapping
    let image = (p.image && String(p.image).trim()) ? p.image : images[key];
    // if still no image, use a local placeholder (avoids remote Unsplash fallback)
    if (!image) {
      image = '/assets/placeholder.svg';
    }
    await stmt.run(id, p.name, p.price, image);
  }
  await stmt.finalize();
  console.log(`Seeded ${sample.length} products with random IDs.`);
  process.exit(0);
})().catch(e => {
  console.error(e);
  process.exit(1);
});

// export sample so other scripts can read it
// ESM export
export { sample };
