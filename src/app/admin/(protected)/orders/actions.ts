'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq, not } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders, orderStatusEnum } from '@/lib/db/schema';
import { requireAdmin } from '@/lib/auth';
import { placeOrder, setItemReturnedQty, setOrderStatus, type OrderInputT, type PlaceOrderResult } from '@/lib/orders';

function back(orderId: string, err?: string): never {
  redirect(`/admin/orders/${orderId}${err ? `?err=${encodeURIComponent(err)}` : ''}`);
}

export async function changeStatus(orderId: string, formData: FormData) {
  await requireAdmin();
  const next = String(formData.get('status'));
  if (!(orderStatusEnum.enumValues as readonly string[]).includes(next)) back(orderId, 'Unknown status');
  const res = await setOrderStatus(orderId, next as (typeof orderStatusEnum.enumValues)[number]);
  revalidatePath('/admin', 'layout');
  back(orderId, res.ok ? undefined : res.error);
}

export async function togglePaid(orderId: string) {
  await requireAdmin();
  await db.update(orders).set({ isPaid: not(orders.isPaid), updatedAt: new Date() }).where(eq(orders.id, orderId));
  revalidatePath(`/admin/orders/${orderId}`);
  back(orderId);
}

export async function setReturned(orderId: string, itemId: string, formData: FormData) {
  await requireAdmin();
  const res = await setItemReturnedQty(itemId, Number(formData.get('qty') || 0));
  revalidatePath('/admin', 'layout');
  back(orderId, res.ok ? undefined : res.error);
}

export async function saveNote(orderId: string, formData: FormData) {
  await requireAdmin();
  await db
    .update(orders)
    .set({ adminNote: String(formData.get('adminNote') || '').slice(0, 1000) || null, updatedAt: new Date() })
    .where(eq(orders.id, orderId));
  back(orderId);
}

export async function createManualOrder(input: OrderInputT): Promise<PlaceOrderResult> {
  await requireAdmin();
  const res = await placeOrder(input, { initialStatus: 'confirmed' });
  if (res.ok) revalidatePath('/admin', 'layout');
  return res;
}
