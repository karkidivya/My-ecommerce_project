import { z } from 'zod';
import { and, eq, gte, inArray, sql } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { db } from '@/lib/db';
import {
  deliveryZones,
  orderItems,
  orders,
  productVariants,
  orderChannelEnum,
  orderSourceEnum,
  paymentMethodEnum,
  type OrderStatus,
} from '@/lib/db/schema';
import { generateOrderNumber, normalizeNepaliPhone, toPaisa, variantLabel } from '@/lib/utils';
import { getSettings } from '@/lib/settings';

type Batch = [BatchItem<'pg'>, ...BatchItem<'pg'>[]];

export const OrderInput = z.object({
  customerName: z.string().trim().min(2, 'Please enter your name').max(80),
  phone: z.string().trim().min(1, 'Please enter your phone number'),
  zoneId: z.string().uuid('Please choose your delivery area'),
  address: z.string().trim().min(4, 'Please enter your delivery address').max(300),
  notes: z.string().trim().max(500).optional().default(''),
  paymentMethod: z.enum(paymentMethodEnum.enumValues).default('cod'),
  tryAtHome: z.boolean().default(false),
  channel: z.enum(orderChannelEnum.enumValues).default('website'),
  source: z.enum(orderSourceEnum.enumValues).nullable().optional(),
  items: z
    .array(z.object({ variantId: z.string().uuid(), quantity: z.number().int().min(1).max(20) }))
    .min(1, 'Your bag is empty'),
});
export type OrderInputT = z.input<typeof OrderInput>;

export type PlaceOrderResult =
  | { ok: true; id: string; orderNumber: string }
  | { ok: false; error: string };

export async function placeOrder(
  raw: OrderInputT,
  opts: { initialStatus?: 'pending' | 'confirmed'; enforceTryLimit?: boolean } = {}
): Promise<PlaceOrderResult> {
  const parsed = OrderInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const input = parsed.data;

  const phone = normalizeNepaliPhone(input.phone);
  if (!phone) return { ok: false, error: 'Please enter a valid 10-digit mobile number (98…/97…)' };

  const settings = await getSettings();

  const [zone] = await db.select().from(deliveryZones).where(eq(deliveryZones.id, input.zoneId));
  if (!zone || zone.status !== 'active') {
    return { ok: false, error: 'Sorry, we don’t deliver to that area yet.' };
  }

  // Merge duplicate lines of the same variant.
  const qty = new Map<string, number>();
  for (const it of input.items) qty.set(it.variantId, (qty.get(it.variantId) ?? 0) + it.quantity);

  const variants = await db.query.productVariants.findMany({
    where: inArray(productVariants.id, [...qty.keys()]),
    with: { product: true },
  });

  const lines = [];
  for (const [variantId, quantity] of qty) {
    const v = variants.find((x) => x.id === variantId);
    if (!v || !v.product.isActive) {
      return { ok: false, error: 'An item in your bag is no longer available. Please remove it.' };
    }
    const label = `${v.product.name}${variantLabel(v.size, v.color) ? ` (${variantLabel(v.size, v.color)})` : ''}`;
    if (v.stock < quantity) {
      return {
        ok: false,
        error: v.stock <= 0 ? `${label} just sold out.` : `Only ${v.stock} left of ${label}.`,
      };
    }
    lines.push({ v, quantity, label });
  }

  const totalQty = lines.reduce((s, l) => s + l.quantity, 0);
  if (
    input.tryAtHome &&
    opts.enforceTryLimit &&
    settings.tryAtHomeMaxItems > 0 &&
    totalQty > settings.tryAtHomeMaxItems
  ) {
    return {
      ok: false,
      error: `Try at home is for up to ${settings.tryAtHomeMaxItems} items per order.`,
    };
  }

  const subtotal = lines.reduce((s, l) => s + l.v.product.price * l.quantity, 0);
  const freeAbove = toPaisa(settings.freeDeliveryAbove);
  const deliveryFee = freeAbove > 0 && subtotal >= freeAbove ? 0 : zone.fee;

  // Reserve stock. Each decrement only succeeds if enough is still there,
  // so two customers can't both buy the last piece.
  const reserved: { id: string; quantity: number }[] = [];
  for (const l of lines) {
    const ok = await db
      .update(productVariants)
      .set({ stock: sql`${productVariants.stock} - ${l.quantity}` })
      .where(and(eq(productVariants.id, l.v.id), gte(productVariants.stock, l.quantity)))
      .returning({ id: productVariants.id });
    if (ok.length === 0) {
      await restock(reserved);
      return { ok: false, error: `${l.label} just sold out.` };
    }
    reserved.push({ id: l.v.id, quantity: l.quantity });
  }

  const now = new Date();
  for (let attempt = 0; attempt < 3; attempt++) {
    const id = crypto.randomUUID();
    const orderNumber = generateOrderNumber();
    try {
      await db.batch([
        db.insert(orders).values({
          id,
          orderNumber,
          customerName: input.customerName,
          phone,
          zoneId: zone.id,
          zoneName: zone.name,
          address: input.address,
          notes: input.notes || null,
          paymentMethod: input.paymentMethod,
          tryAtHome: input.tryAtHome,
          channel: input.channel,
          source: input.source ?? null,
          status: opts.initialStatus ?? 'pending',
          confirmedAt: opts.initialStatus === 'confirmed' ? now : null,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
        }),
        db.insert(orderItems).values(
          lines.map((l) => ({
            orderId: id,
            productId: l.v.productId,
            variantId: l.v.id,
            productName: l.v.product.name,
            size: l.v.size,
            color: l.v.color,
            image: l.v.product.images[0] ?? null,
            unitPrice: l.v.product.price,
            quantity: l.quantity,
          }))
        ),
      ]);
      return { ok: true, id, orderNumber };
    } catch (err) {
      const dup = String(err).includes('orders_number_idx');
      if (!dup || attempt === 2) {
        await restock(reserved);
        console.error('placeOrder failed', err);
        return { ok: false, error: 'Could not place the order. Please try again or call us.' };
      }
    }
  }
  await restock(reserved);
  return { ok: false, error: 'Could not place the order. Please try again.' };
}

async function restock(lines: { id: string; quantity: number }[]) {
  const qs = lines
    .filter((l) => l.quantity > 0)
    .map((l) =>
      db
        .update(productVariants)
        .set({ stock: sql`${productVariants.stock} + ${l.quantity}` })
        .where(eq(productVariants.id, l.id))
    );
  if (qs.length) await db.batch(qs as unknown as Batch);
}

// ─── Status changes ─────────────────────────────────────────────────────────

const ALLOWED_FROM: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed'],
  confirmed: ['pending'],
  delivered: ['pending', 'confirmed'],
  cancelled: ['pending', 'confirmed'],
  returned: ['delivered'],
};

export function nextStatuses(current: OrderStatus): OrderStatus[] {
  return (Object.keys(ALLOWED_FROM) as OrderStatus[]).filter((s) =>
    ALLOWED_FROM[s].includes(current)
  );
}

export async function setOrderStatus(
  orderId: string,
  next: OrderStatus
): Promise<{ ok: boolean; error?: string }> {
  const now = new Date();
  const stamp =
    next === 'confirmed'
      ? { confirmedAt: now }
      : next === 'delivered'
        ? { deliveredAt: now }
        : next === 'cancelled'
          ? { cancelledAt: now }
          : next === 'returned'
            ? { returnedAt: now }
            : {};

  // Conditional on the current status, so a double-tap can't restock twice.
  const updated = await db
    .update(orders)
    .set({ status: next, updatedAt: now, ...stamp })
    .where(and(eq(orders.id, orderId), inArray(orders.status, ALLOWED_FROM[next])))
    .returning({ id: orders.id });
  if (updated.length === 0) {
    return { ok: false, error: 'This order was already updated. Refresh the page.' };
  }

  if (next === 'cancelled' || next === 'returned') {
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    await restock(
      items
        .filter((i) => i.variantId)
        .map((i) => ({ id: i.variantId!, quantity: i.quantity - i.returnedQty }))
    );
    if (next === 'returned') {
      await db
        .update(orderItems)
        .set({ returnedQty: sql`${orderItems.quantity}` })
        .where(eq(orderItems.orderId, orderId));
    }
  }
  return { ok: true };
}

/** Partial return on a delivered order (e.g. kept 1 of 3 on try-at-home). */
export async function setItemReturnedQty(
  itemId: string,
  qty: number
): Promise<{ ok: boolean; error?: string }> {
  const item = await db.query.orderItems.findFirst({
    where: eq(orderItems.id, itemId),
    with: { order: true },
  });
  if (!item) return { ok: false, error: 'Item not found' };
  if (item.order.status !== 'delivered') {
    return { ok: false, error: 'Mark the order delivered first.' };
  }
  const target = Math.max(0, Math.min(item.quantity, Math.floor(qty)));
  const delta = target - item.returnedQty;
  if (delta === 0) return { ok: true };

  const updated = await db
    .update(orderItems)
    .set({ returnedQty: target })
    .where(and(eq(orderItems.id, itemId), eq(orderItems.returnedQty, item.returnedQty)))
    .returning({ id: orderItems.id });
  if (updated.length === 0) return { ok: false, error: 'Already updated. Refresh the page.' };

  if (item.variantId) {
    await db
      .update(productVariants)
      .set({ stock: sql`GREATEST(${productVariants.stock} + ${delta}, 0)` })
      .where(eq(productVariants.id, item.variantId));
  }

  // Everything came back → the whole order counts as returned.
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, item.orderId));
  if (items.every((i) => i.returnedQty >= i.quantity)) {
    await db
      .update(orders)
      .set({ status: 'returned', returnedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(orders.id, item.orderId), eq(orders.status, 'delivered')));
  }
  return { ok: true };
}

export { STATUS_LABEL, PAYMENT_LABEL, CHANNEL_LABEL, SOURCE_LABEL } from './order-labels';
