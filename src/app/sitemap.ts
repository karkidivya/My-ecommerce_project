import type { MetadataRoute } from 'next';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { products } from '@/lib/db/schema';

export const dynamic = 'force-dynamic';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3008';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await db
    .select({ slug: products.slug, updatedAt: products.updatedAt })
    .from(products)
    .where(eq(products.isActive, true));
  return [
    { url: APP_URL, changeFrequency: 'daily', priority: 1 },
    { url: `${APP_URL}/new`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${APP_URL}/shop`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${APP_URL}/help`, changeFrequency: 'monthly', priority: 0.4 },
    ...rows.map((r) => ({ url: `${APP_URL}/p/${r.slug}`, lastModified: r.updatedAt, priority: 0.7 })),
  ];
}
