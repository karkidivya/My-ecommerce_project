import { cache } from 'react';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { settings as settingsTable } from '@/lib/db/schema';
import { DEFAULT_POPUP, type PopupConfig } from '@/lib/popup';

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

  // ── Home page (edited in /admin/homepage) ──
  /** Visible sections in display order, comma separated. See HOME_SECTIONS. */
  homeSections: string;
  heroEyebrow: string;
  heroTitle: string;
  heroTitleItalic: string;
  heroPrimaryCta: string;
  trustItems: string; // one per line: "English | नेपाली"
  virtualTitle: string;
  virtualText: string;
  virtualTextNe: string;
  newEyebrow: string;
  newTitle: string;
  newTitleNe: string;
  categoriesEyebrow: string;
  categoriesTitle: string;
  rackTheme: string; // a key of RACK_THEMES (lib/rack-theme.ts)
  howEyebrow: string;
  howTitle: string;
  howSteps: string; // one per line: "Title | description | नेपाली"
  visitEyebrow: string;
  visitTitle: string;

  /** Welcome pop-up (edited in /admin/popup). Read it through normalizePopup(). */
  popup: PopupConfig;
}

export const HOME_SECTIONS = [
  { key: 'hero', label: 'Hero (top banner)' },
  { key: 'categories', label: 'Clothes rack (shop by category)' },
  { key: 'trust', label: 'Promise strip' },
  { key: 'virtual', label: 'Virtual shop banner' },
  { key: 'new', label: 'New arrivals' },
  { key: 'how', label: 'How ordering works' },
  { key: 'visit', label: 'Visit / contact' },
] as const;

export type HomeSectionKey = (typeof HOME_SECTIONS)[number]['key'];

export function homeSectionOrder(value: string): HomeSectionKey[] {
  const valid = new Set<string>(HOME_SECTIONS.map((x) => x.key));
  return [...new Set(value.split(',').map((x) => x.trim()))].filter((x): x is HomeSectionKey => valid.has(x));
}

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: 'Serin Charm',
  tagline: 'Thoughtfully chosen clothing, delivered the same day in Gaighat.',
  taglineNe: 'गाईघाटमा सोही दिन डेलिभरी',
  announcement: 'Same-day delivery in Gaighat · Try at home, pay only for what you keep',
  phone: '9863867235',
  whatsapp: '9779863867235',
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

  homeSections: HOME_SECTIONS.map((x) => x.key).join(','),
  heroEyebrow: 'Gaighat · Udayapur',
  heroTitle: 'Dressed well,',
  heroTitleItalic: 'delivered today.',
  heroPrimaryCta: 'Shop New In',
  trustItems: [
    'Same-day delivery | सोही दिन डेलिभरी',
    'Try at home | घरमै लगाएर हेर्नुहोस्',
    'Easy exchange | सजिलो साटफेर',
    'Pay on delivery | डेलिभरीमा भुक्तानी',
  ].join('\n'),
  virtualTitle: 'Step inside the shop',
  virtualText: 'Look around our racks from your phone',
  virtualTextNe: 'पसल घुम्नुहोस्',
  newEyebrow: 'Just landed',
  newTitle: 'New Arrivals',
  newTitleNe: 'नयाँ आगमन',
  categoriesEyebrow: 'Browse',
  categoriesTitle: 'Shop by category',
  rackTheme: 'walnut',
  howEyebrow: 'Simple & personal',
  howTitle: 'How ordering works',
  howSteps: [
    'Choose | Pick your size and colour, then order here or on WhatsApp / Viber. | मन परेको लुगा छान्नुहोस्',
    'We deliver today | The owner brings it to your door — same day in Gaighat. | आजै घरमा डेलिभरी',
    'Try, then pay | Try it on at home. Pay cash or eSewa / Khalti QR for what you keep. | लगाएर हेर्नुहोस्, अनि तिर्नुहोस्',
  ].join('\n'),
  visitEyebrow: 'Find us',
  visitTitle: 'Visit the shop',

  popup: DEFAULT_POPUP,
};

/** "a | b | c" lines → string arrays (empty lines dropped). */
export function splitLines(text: string): string[][] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split('|').map((p) => p.trim()));
}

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
