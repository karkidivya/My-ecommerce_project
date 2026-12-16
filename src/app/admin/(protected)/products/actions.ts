'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { and, eq, inArray, like, ne } from 'drizzle-orm';
import { db } from '@/lib/db';
import { products, productVariants, type SizeChart } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { slugify, toPaisa } from '@/lib/utils';

const ProductSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short'),
  nameNe: z.string().trim().optional(),
  slug: z.string().trim().optional(),
  categoryId: z.string().uuid().optional().or(z.literal('')),
  price: z.coerce.number().positive('Price must be more than 0'),
  compareAtPrice: z.coerce.number().min(0).optional(),
  description: z.string().optional(),
  fabric: z.string().trim().optional(),
  images: z.array(z.string().url()).max(12),
  variants: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        size: z.string().trim().max(20),
        color: z.string().trim().max(40),
        colorHex: z.string().nullable().optional(),
        stock: z.coerce.number().int().min(0),
      })
    )
    .min(1),
  sizeChart: z.string().optional(),
  isActive: z.boolean(),
  pinNew: z.boolean(),
  sortOrder: z.coerce.number().int().default(0),
});

/** "Size, Chest, Length\nS, 92, 68" → { headers, rows }. Commas or tabs. */
function parseSizeChart(text?: string): SizeChart | null {
  const lines = (text ?? '')
    .split('\n')
    .map((l) => l.split(/\t|,/).map((c) => c.trim()))
    .filter((r) => r.some(Boolean));
  if (lines.length < 2) return null;
  const [headers, ...rows] = lines;
  return { headers, rows: rows.map((r) => headers.map((_, i) => r[i] ?? '')) };
}

async function uniqueSlug(base: string, excludeId?: string) {
  const taken = await db
    .select({ slug: products.slug })
    .from(products)
    .where(and(like(products.slug, `${base}%`), excludeId ? ne(products.id, excludeId) : undefined));
  const set = new Set(taken.map((t) => t.slug));
  if (!set.has(base)) return base;
  for (let i = 2; ; i++) if (!set.has(`${base}-${i}`)) return `${base}-${i}`;
}

export async function saveProduct(id: string | null, formData: FormData) {
  await requireAdmin();
  const parsed = ProductSchema.safeParse({
    name: formData.get('name'),
    nameNe: formData.get('nameNe') || undefined,
    slug: formData.get('slug') || undefined,
    categoryId: formData.get('categoryId') || '',
    price: formData.get('price'),
    compareAtPrice: formData.get('compareAtPrice') || undefined,
    description: formData.get('description') || undefined,
    fabric: formData.get('fabric') || undefined,
    images: JSON.parse(String(formData.get('images') || '[]')),
    variants: JSON.parse(String(formData.get('variants') || '[]')),
    sizeChart: formData.get('sizeChart') || undefined,
    isActive: formData.get('isActive') === 'on',
    pinNew: formData.get('pinNew') === 'on',
    sortOrder: formData.get('sortOrder') || 0,
  });
  const back = id ? `/admin/products/${id}` : '/admin/products/new';
  if (!parsed.success) {
    redirect(`${back}?err=${encodeURIComponent(parsed.error.issues[0].message)}`);
  }
  const d = parsed.data;

  // Drop duplicate size/colour combos (keep the first).
  const seen = new Set<string>();
  const variants = d.variants.filter((v) => {
    const k = `${v.size}\u0000${v.color}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  const slug = await uniqueSlug(slugify(d.slug || d.name) || 'item', id ?? undefined);
  const values = {
    name: d.name,
    nameNe: d.nameNe || null,
    slug,
    categoryId: d.categoryId || null,
    price: toPaisa(d.price),
    compareAtPrice: d.compareAtPrice ? toPaisa(d.compareAtPrice) : null,
    description: d.description?.trim() || null,
    fabric: d.fabric || null,
    images: d.images,
    sizeChart: parseSizeChart(d.sizeChart),
    isActive: d.isActive,
    pinNew: d.pinNew,
    sortOrder: d.sortOrder,
    updatedAt: new Date(),
  };

  let productId = id;
  if (id) {
    await db.update(products).set(values).where(eq(products.id, id));
  } else {
    const [row] = await db.insert(products).values(values).returning({ id: products.id });
    productId = row.id;
  }

  // Sync variants: delete removed, update existing, insert new.
  const existing = await db.select().from(productVariants).where(eq(productVariants.productId, productId!));
  const byCombo = new Map(existing.map((v) => [`${v.size}\u0000${v.color}`, v]));
  const byId = new Map(existing.map((v) => [v.id, v]));
  const keep = new Set<string>();
  const plan = variants.map((v, i) => {
    const match = (v.id && byId.get(v.id)) || byCombo.get(`${v.size}\u0000${v.color}`);
    if (match) keep.add(match.id);
    return { match, v, i };
  });
  const remove = existing.filter((v) => !keep.has(v.id)).map((v) => v.id);
  if (remove.length) await db.delete(productVariants).where(inArray(productVariants.id, remove));
  for (const { match, v, i } of plan) {
    const data = { size: v.size, color: v.color, colorHex: v.color ? v.colorHex || null : null, stock: v.stock, sortOrder: i };
    if (match) await db.update(productVariants).set(data).where(eq(productVariants.id, match.id));
    else await db.insert(productVariants).values({ ...data, productId: productId! });
  }

  revalidatePath('/', 'layout');
  redirect(`/admin/products?ok=${encodeURIComponent(`Saved “${d.name}”`)}`);
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  await db.delete(products).where(eq(products.id, id));
  revalidatePath('/', 'layout');
  redirect('/admin/products?ok=Product%20deleted');
}
