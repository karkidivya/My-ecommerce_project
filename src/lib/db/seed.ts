/**
 * Seeds categories, delivery zones and a few sample products (no photos —
 * add real ones from /admin). Safe to re-run: skips anything that exists.
 *   npm run db:seed
 */
import 'dotenv/config';
import { db } from './index';
import { categories, deliveryZones, products, productVariants, settings } from './schema';

async function main() {
  await db.insert(settings).values({ id: 1, data: {} }).onConflictDoNothing();

  const cats = await db
    .insert(categories)
    .values([
      { name: 'Women', nameNe: 'महिला', slug: 'women', sortOrder: 0 },
      { name: 'Men', nameNe: 'पुरुष', slug: 'men', sortOrder: 1 },
      { name: 'Kurta & Ethnic', nameNe: 'कुर्ता', slug: 'kurta-ethnic', sortOrder: 2 },
      { name: 'Winter', nameNe: 'जाडो', slug: 'winter', sortOrder: 3 },
    ])
    .onConflictDoNothing()
    .returning();

  const existingZones = await db.select().from(deliveryZones);
  if (existingZones.length === 0) {
    await db.insert(deliveryZones).values([
      { name: 'Gaighat Bazaar', nameNe: 'गाईघाट बजार', fee: 0, eta: 'Same day', status: 'active', sortOrder: 0 },
      { name: 'Triyuga (outside bazaar)', nameNe: 'त्रियुगा', fee: 10000, eta: 'Same day', status: 'coming_soon', sortOrder: 1 },
      { name: 'Katari', nameNe: 'कटारी', fee: 15000, eta: 'Next day', status: 'coming_soon', sortOrder: 2 },
      { name: 'Beltar', nameNe: 'बेल्टार', fee: 15000, eta: 'Next day', status: 'coming_soon', sortOrder: 3 },
    ]);
  }

  const existingProducts = await db.select({ id: products.id }).from(products).limit(1);
  if (existingProducts.length === 0 && cats.length > 0) {
    const bySlug = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
    const chartTop = {
      headers: ['Size', 'Chest', 'Length', 'Shoulder'],
      rows: [
        ['S', '92', '68', '42'],
        ['M', '97', '70', '44'],
        ['L', '102', '72', '46'],
        ['XL', '107', '74', '48'],
      ],
    };
    const samples = [
      {
        name: 'Linen Kurta Set',
        nameNe: 'लिनेन कुर्ता सेट',
        slug: 'linen-kurta-set',
        categoryId: bySlug['kurta-ethnic'],
        price: 285000,
        compareAtPrice: 320000,
        description: 'Breathable linen-blend kurta with straight pants. Relaxed fit, side slits, easy for daily wear.',
        fabric: 'Linen blend · gentle hand wash',
        sizeChart: chartTop,
        variants: [
          ['S', 'Ivory', '#efe9dc', 2], ['M', 'Ivory', '#efe9dc', 3], ['L', 'Ivory', '#efe9dc', 1], ['XL', 'Ivory', '#efe9dc', 0],
          ['S', 'Sage', '#9caf88', 1], ['M', 'Sage', '#9caf88', 2], ['L', 'Sage', '#9caf88', 2], ['XL', 'Sage', '#9caf88', 1],
        ],
      },
      {
        name: 'Oversized Cotton Shirt',
        nameNe: 'कटन सर्ट',
        slug: 'oversized-cotton-shirt',
        categoryId: bySlug['men'],
        price: 165000,
        compareAtPrice: null,
        description: 'Soft, structured cotton shirt with a relaxed drop shoulder. Wear buttoned or open over a tee.',
        fabric: '100% cotton · machine wash cold',
        sizeChart: chartTop,
        variants: [
          ['M', 'White', '#ffffff', 3], ['L', 'White', '#ffffff', 2], ['XL', 'White', '#ffffff', 1],
          ['M', 'Black', '#1c1917', 2], ['L', 'Black', '#1c1917', 2], ['XL', 'Black', '#1c1917', 0],
        ],
      },
      {
        name: 'Knit Cardigan',
        nameNe: 'ऊनी कार्डिगन',
        slug: 'knit-cardigan',
        categoryId: bySlug['winter'],
        price: 220000,
        compareAtPrice: null,
        description: 'Warm, mid-weight knit cardigan for Udayapur winter mornings.',
        fabric: 'Acrylic-wool blend · hand wash',
        sizeChart: null,
        variants: [['', 'Maroon', '#6b2333', 3], ['', 'Oatmeal', '#d8cbb3', 2]],
      },
    ];
    for (const { variants, ...p } of samples) {
      const [row] = await db.insert(products).values(p).returning({ id: products.id });
      await db.insert(productVariants).values(
        variants.map(([size, color, colorHex, stock], i) => ({
          productId: row.id,
          size: size as string,
          color: color as string,
          colorHex: colorHex as string,
          stock: stock as number,
          sortOrder: i,
        }))
      );
    }
  }

  console.log('✓ Seed complete');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
