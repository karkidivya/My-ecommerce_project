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

interface ListOpts {
  categoryId?: string;
  newArrivalDays: number;
  newOnly?: boolean;
  limit?: number;
  excludeId?: string;
}

async function findProducts(opts: ListOpts) {
  const where: SQL[] = [eq(products.isActive, true)];
  if (opts.categoryId) where.push(eq(products.categoryId, opts.categoryId));
  if (opts.excludeId) where.push(ne(products.id, opts.excludeId));
  if (opts.newOnly) {
    const since = new Date(Date.now() - opts.newArrivalDays * 86_400_000);
    where.push(or(gte(products.createdAt, since), eq(products.pinNew, true))!);
  }

  return db.query.products.findMany({
    where: and(...where),
    with: { variants: { orderBy: [asc(productVariants.sortOrder)] } },
    orderBy: opts.newOnly
      ? [desc(products.createdAt)]
      : [asc(products.sortOrder), desc(products.createdAt)],
    limit: opts.limit,
  });
}

// Sold-out pieces sink to the bottom so the grid leads with what's buyable.
const buyableFirst = <T extends { soldOut: boolean }>(xs: T[]) => xs.sort((a, b) => Number(a.soldOut) - Number(b.soldOut));

export async function listProducts(opts: ListOpts): Promise<CardProduct[]> {
  const rows = await findProducts(opts);
  return buyableFirst(rows.map((r) => toCard(r, opts.newArrivalDays)));
}

export interface RackVariant {
  id: string;
  size: string;
  color: string;
  colorHex: string | null;
  stock: number;
}

/** Cards plus what the virtual shop needs to pick a size without leaving the rack. */
export async function listRackProducts(opts: ListOpts): Promise<(CardProduct & { images: string[]; variants: RackVariant[] })[]> {
  const rows = await findProducts(opts);
  return buyableFirst(
    rows.map((r) => ({
      ...toCard(r, opts.newArrivalDays),
      images: r.images.slice(0, 4),
      variants: r.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, colorHex: v.colorHex, stock: v.stock })),
    }))
  );
}

export interface CategoryRackData {
  id: string;
  slug: string;
  name: string;
  items: { id: string; slug: string; name: string; price: number; image: string; isNew: boolean; soldOut: boolean }[];
}

/**
 * The home page rack: a few pieces per category, from one query. Pieces without
 * a photo are left off, and so are categories with nothing to hang.
 */
export async function listCategoryRacks(
  cats: { id: string; slug: string; name: string }[],
  newArrivalDays: number,
  perCategory = 6
): Promise<CategoryRackData[]> {
  const rows = await findProducts({ newArrivalDays });
  return cats
    .map(({ id, slug, name }) => ({
      id,
      slug,
      name,
      items: buyableFirst(rows.filter((r) => r.categoryId === id && r.images[0]).map((r) => toCard(r, newArrivalDays)))
        .slice(0, perCategory)
        .map((p) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
          price: p.price,
          image: p.image!,
          isNew: p.isNew,
          soldOut: p.soldOut,
        })),
    }))
    .filter((r) => r.items.length > 0);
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
