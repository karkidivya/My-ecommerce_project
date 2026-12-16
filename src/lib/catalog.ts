import { and, asc, desc, eq, gte, ne, or, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { categories, deliveryZones, products, productVariants } from '@/lib/db/schema';
import type { Variant } from '@/lib/db/schema';

export interface CardProduct {
  id: string;
  slug: string;
  name: string;
  nameNe: string | null;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  isNew: boolean;
  soldOut: boolean;
  fewLeft: boolean;
  colors: { name: string; hex: string | null }[];
  sizes: string[];
}

export function isNewProduct(p: { createdAt: Date; pinNew: boolean }, days: number) {
  return p.pinNew || Date.now() - p.createdAt.getTime() < days * 86_400_000;
}

function toCard(
  p: typeof products.$inferSelect & { variants: Variant[] },
  newDays: number
): CardProduct {
  const stock = p.variants.reduce((s, v) => s + v.stock, 0);
  const colors = new Map<string, string | null>();
  const sizes: string[] = [];
  for (const v of p.variants) {
    if (v.color && !colors.has(v.color)) colors.set(v.color, v.colorHex);
    if (v.size && !sizes.includes(v.size) && v.stock > 0) sizes.push(v.size);
  }
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    nameNe: p.nameNe,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    image: p.images[0] ?? null,
    isNew: isNewProduct(p, newDays),
    soldOut: stock <= 0,
    fewLeft: stock > 0 && stock <= 3,
    colors: [...colors].map(([name, hex]) => ({ name, hex })),
    sizes,
  };
}

export async function getCategories() {
  return db
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function listProducts(opts: {
  categoryId?: string;
  newArrivalDays: number;
  newOnly?: boolean;
  limit?: number;
  excludeId?: string;
}): Promise<CardProduct[]> {
  const where: SQL[] = [eq(products.isActive, true)];
  if (opts.categoryId) where.push(eq(products.categoryId, opts.categoryId));
  if (opts.excludeId) where.push(ne(products.id, opts.excludeId));
  if (opts.newOnly) {
    const since = new Date(Date.now() - opts.newArrivalDays * 86_400_000);
    where.push(or(gte(products.createdAt, since), eq(products.pinNew, true))!);
  }

  const rows = await db.query.products.findMany({
    where: and(...where),
    with: { variants: { orderBy: [asc(productVariants.sortOrder)] } },
    orderBy: opts.newOnly
      ? [desc(products.createdAt)]
      : [asc(products.sortOrder), desc(products.createdAt)],
    limit: opts.limit,
  });

  const cards = rows.map((r) => toCard(r, opts.newArrivalDays));
  // Sold-out pieces sink to the bottom so the grid leads with what's buyable.
  return cards.sort((a, b) => Number(a.soldOut) - Number(b.soldOut));
}

export async function getProductBySlug(slug: string) {
  return db.query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.isActive, true)),
    with: {
      variants: { orderBy: [asc(productVariants.sortOrder)] },
      category: true,
    },
  });
}

export async function getZones(includeHidden = false) {
  const rows = await db
    .select()
    .from(deliveryZones)
    .orderBy(asc(deliveryZones.sortOrder), asc(deliveryZones.name));
  return includeHidden ? rows : rows.filter((z) => z.status !== 'hidden');
}
