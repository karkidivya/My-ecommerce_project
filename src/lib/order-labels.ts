// Plain constants — safe to import from client components.
import type { OrderStatus } from '@/lib/db/schema';

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'New',
  confirmed: 'Confirmed',
  delivered: 'Delivered',
  returned: 'Returned',
  cancelled: 'Cancelled',
};

export const PAYMENT_LABEL = {
  cod: 'Cash on delivery',
  esewa_qr: 'eSewa QR on delivery',
  khalti_qr: 'Khalti QR on delivery',
} as const;

export const CHANNEL_LABEL = {
  website: 'Website',
  whatsapp: 'WhatsApp',
  viber: 'Viber',
  phone: 'Phone call',
  walk_in: 'Walk-in',
  messenger: 'Messenger',
  instagram_dm: 'Instagram DM',
} as const;

export const SOURCE_LABEL = {
  facebook: 'Facebook',
  tiktok: 'TikTok',
  instagram: 'Instagram',
  friend: 'Friend / family',
  google: 'Google',
  returning: 'Returning customer',
  other: 'Other',
} as const;
