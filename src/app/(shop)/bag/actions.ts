'use server';

import { placeOrder, type OrderInputT, type PlaceOrderResult } from '@/lib/orders';

export async function submitOrder(
  input: Omit<OrderInputT, 'channel'> & { website?: string }
): Promise<PlaceOrderResult> {
  // Honeypot: real customers never see or fill this field.
  if (input.website) return { ok: false, error: 'Could not place the order.' };
  const { website: _hp, ...rest } = input;
  return placeOrder({ ...rest, channel: 'website' }, { enforceTryLimit: true });
}
