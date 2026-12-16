'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { productVariants } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';

// Applies the *difference* the owner typed, so an order placed while this
// page was open isn't overwritten.
export async function saveStock(formData: FormData) {
  await requireAdmin();
  let changed = 0;
  for (const [k, v] of formData.entries()) {
    if (!k.startsWith('stock:')) continue;
    const id = k.slice(6);
    const next = Math.max(0, Math.floor(Number(v)));
    const orig = Number(formData.get(`orig:${id}`));
    if (!Number.isFinite(next) || !Number.isFinite(orig) || next === orig) continue;
    await db
      .update(productVariants)
      .set({ stock: sql`GREATEST(${productVariants.stock} + ${next - orig}, 0)` })
      .where(eq(productVariants.id, id));
    changed++;
  }
  revalidatePath('/', 'layout');
  const q = String(formData.get('q') || '');
  redirect(`/admin/stock?ok=${encodeURIComponent(changed ? `Updated ${changed} item${changed > 1 ? 's' : ''}` : 'No changes')}${q}`);
}
