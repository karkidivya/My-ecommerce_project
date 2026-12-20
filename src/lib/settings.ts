import { cache } from 'react';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { settings as settingsTable } from '@/lib/db/schema';

export interface ShopSettings {
  shopName: string;
  tagline: string;
  taglineNe: string;
  announcement: string;
  phone: string; // shown + tel: link, e.g. 98XXXXXXXX
  whatsapp: string; // digits incl. country code, e.g. 97798XXXXXXXX
  viber: string; // digits incl. country code
  address: string;
  addressNe: string;
  mapUrl: string;
  hours: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  esewaId: string;
  esewaQrUrl: string;
  khaltiId: string;
  khaltiQrUrl: string;
  exchangePolicy: string; // one point per line
  tryAtHomePolicy: string; // one point per line
  newArrivalDays: number;
  tryAtHomeMaxItems: number; // 0 = no limit
  freeDeliveryAbove: number; // rupees, 0 = never free
  heroImage: string;
}

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: 'Serin Charm',
  tagline: 'Thoughtfully chosen clothing, delivered the same day in Gaighat.',
  taglineNe: 'गाईघाटमा सोही दिन डेलिभरी',
  announcement: 'Same-day delivery in Gaighat · Try at home, pay only for what you keep',
  phone: '9800000000',
  whatsapp: '9779800000000',
  viber: '9779800000000',
  address: 'Main Road, Gaighat, Udayapur',
  addressNe: 'मूल सडक, गाईघाट, उदयपुर',
  mapUrl: 'https://maps.google.com/?q=Gaighat,+Udayapur,+Nepal',
  hours: 'Every day, 9am – 8pm',
  facebookUrl: '',
  instagramUrl: '',
  tiktokUrl: '',
  esewaId: '',
  esewaQrUrl: '',
  khaltiId: '',
  khaltiQrUrl: '',
  exchangePolicy: [
    'Exchange for a different size or colour within 3 days of delivery.',
    'Items must be unworn, unwashed, with tags attached.',
    'Wrong size? We pick up and drop the new size for free in Gaighat.',
    'Sale items and innerwear cannot be returned.',
    'Damaged or wrong item? Full refund or replacement — just call us.',
  ].join('\n'),
  tryAtHomePolicy: [
    'We bring your order to your door and wait while you try it on.',
    'Pay only for what you keep — hand back the rest on the spot.',
    'Up to 3 items per order on try-at-home.',
    'Please keep the tags on while trying.',
  ].join('\n'),
  newArrivalDays: 21,
  tryAtHomeMaxItems: 3,
  freeDeliveryAbove: 0,
  heroImage: '',
};

/** Shop settings, merged over defaults. Cached per request. */
export const getSettings = cache(async (): Promise<ShopSettings> => {
  const [row] = await db.select().from(settingsTable).where(eq(settingsTable.id, 1));
  return { ...DEFAULT_SETTINGS, ...((row?.data ?? {}) as Partial<ShopSettings>) };
});

export function policyLines(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export function whatsappLink(number: string, text?: string) {
  const n = number.replace(/\D/g, '');
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

// Viber can't pre-fill a message in a specific chat, so the product page
// copies the message to the clipboard before opening the chat.
export function viberLink(number: string) {
  return `viber://chat?number=%2B${number.replace(/\D/g, '')}`;
}

export function telLink(number: string) {
  return `tel:${number.replace(/[^\d+]/g, '')}`;
}
