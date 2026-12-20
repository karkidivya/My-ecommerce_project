/**
 * Seeds settings, categories and delivery zones. Add products from /admin
 * (or preview with `npm run db:seed:demo`). Safe to re-run.
 *   npm run db:seed
 */
import 'dotenv/config';
import { db } from './index';
import { categories, deliveryZones, settings } from './schema';

async function main() {
  await db.insert(settings).values({ id: 1, data: {} }).onConflictDoNothing();

  await db
    .insert(categories)
    .values([
      { name: 'Women', nameNe: 'महिला', slug: 'women', sortOrder: 0 },
      { name: 'Men', nameNe: 'पुरुष', slug: 'men', sortOrder: 1 },
      { name: 'Kurta & Ethnic', nameNe: 'कुर्ता', slug: 'kurta-ethnic', sortOrder: 2 },
      { name: 'Winter', nameNe: 'जाडो', slug: 'winter', sortOrder: 3 },
    ])
    .onConflictDoNothing();

  const existingZones = await db.select().from(deliveryZones);
  if (existingZones.length === 0) {
    await db.insert(deliveryZones).values([
      { name: 'Gaighat Bazaar', nameNe: 'गाईघाट बजार', fee: 0, eta: 'Same day', status: 'active', sortOrder: 0 },
      { name: 'Triyuga (outside bazaar)', nameNe: 'त्रियुगा', fee: 10000, eta: 'Same day', status: 'coming_soon', sortOrder: 1 },
      { name: 'Katari', nameNe: 'कटारी', fee: 15000, eta: 'Next day', status: 'coming_soon', sortOrder: 2 },
      { name: 'Beltar', nameNe: 'बेल्टार', fee: 15000, eta: 'Next day', status: 'coming_soon', sortOrder: 3 },
    ]);
  }

  console.log('✓ Seed complete');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
