// Welcome pop-up shown when someone opens the shop (edited in /admin/popup).
// Client-safe: no database imports, so the editor and the shop can both use it.

export const POPUP_THEMES = [
  { key: 'cream', label: 'Cream', swatch: '#fdf4e3', ink: '#532914' },
  { key: 'oxblood', label: 'Wine', swatch: '#6d2433', ink: '#fdf4e3' },
  { key: 'dark', label: 'Night', swatch: '#1c1917', ink: '#f9f6f1' },
  { key: 'festive', label: 'Festival', swatch: '#b3202f', ink: '#ffd76a' },
  { key: 'green', label: 'Fresh green', swatch: '#14532d', ink: '#ecfdf5' },
] as const;
export type PopupTheme = (typeof POPUP_THEMES)[number]['key'];

export const POPUP_FREQUENCIES = [
  { key: 'once', label: 'Once per visitor', hint: 'Shown again only after you save a change.' },
  { key: 'daily', label: 'Once a day' },
  { key: 'session', label: 'Each new visit' },
  { key: 'always', label: 'Every time the site opens' },
] as const;
export type PopupFrequency = (typeof POPUP_FREQUENCIES)[number]['key'];

/** Where the button goes. `whatsapp` opens a chat with the shop. */
export const POPUP_LINKS = [
  { key: '/new', label: 'New arrivals' },
  { key: '/shop', label: 'All clothing' },
  { key: '/virtual', label: 'Virtual shop' },
  { key: 'whatsapp', label: 'WhatsApp chat' },
  { key: '/help', label: 'Help page' },
  { key: 'custom', label: 'Other link…' },
] as const;

export type PopupImageMode = 'none' | 'newest' | 'custom';

export interface PopupContent {
  theme: PopupTheme;
  eyebrow: string;
  title: string;
  titleNe: string;
  text: string;
  code: string; // optional offer code customers mention when ordering
  buttonText: string;
  buttonLink: string; // a path, a full https link, or "whatsapp"
  dismissText: string;
  imageMode: PopupImageMode;
  image: string; // used when imageMode is "custom"
}

export interface PopupConfig extends PopupContent {
  enabled: boolean;
  template: string;
  delaySeconds: number;
  frequency: PopupFrequency;
  pages: 'home' | 'all';
  startsOn: string; // YYYY-MM-DD (Nepal time), '' = no start date
  endsOn: string; // YYYY-MM-DD, '' = no end date
  version: string; // changes on every save, so "once" pop-ups show again after an edit
}

export interface PopupTemplate {
  key: string;
  name: string;
  about: string;
  content: PopupContent;
}

export const POPUP_TEMPLATES: PopupTemplate[] = [
  {
    key: 'new-drop',
    name: 'New arrivals',
    about: 'Tell visitors fresh designs just landed. Uses your newest product photo.',
    content: {
      theme: 'cream',
      eyebrow: 'Just landed',
      title: 'New designs are in',
      titleNe: 'नयाँ डिजाइन आइपुग्यो',
      text: 'Fresh pieces arrived this week. Small stock, so the best sizes go first.',
      code: '',
      buttonText: 'See what’s new',
      buttonLink: '/new',
      dismissText: 'Maybe later',
      imageMode: 'newest',
      image: '',
    },
  },
  {
    key: 'festival-sale',
    name: 'Festival sale',
    about: 'Dashain, Tihar or New Year offer with a code to mention when ordering.',
    content: {
      theme: 'festive',
      eyebrow: 'Dashain offer',
      title: '10% off everything',
      titleNe: 'दशैं विशेष छुट',
      text: 'Mention the code when you order on WhatsApp or at the door. Offer ends soon.',
      code: 'DASHAIN10',
      buttonText: 'Shop the offer',
      buttonLink: '/shop',
      dismissText: 'No thanks',
      imageMode: 'none',
      image: '',
    },
  },
  {
    key: 'free-delivery',
    name: 'Free delivery',
    about: 'Announce free same-day delivery for a day or a weekend.',
    content: {
      theme: 'green',
      eyebrow: 'Today only',
      title: 'Free delivery in Gaighat',
      titleNe: 'आज निःशुल्क डेलिभरी',
      text: 'Order before 5pm and we bring it to your door today. Try it on, pay only for what you keep.',
      code: '',
      buttonText: 'Start shopping',
      buttonLink: '/shop',
      dismissText: 'Close',
      imageMode: 'none',
      image: '',
    },
  },
  {
    key: 'virtual-shop',
    name: 'Virtual shop',
    about: 'Invite visitors to walk through the 3D shop from their phone.',
    content: {
      theme: 'dark',
      eyebrow: 'New',
      title: 'Walk through our shop',
      titleNe: 'फोनबाटै पसल घुम्नुहोस्',
      text: 'Swipe along the racks, pick a piece and try it on, just like being in the shop.',
      code: '',
      buttonText: 'Step inside',
      buttonLink: '/virtual',
      dismissText: 'Not now',
      imageMode: 'none',
      image: '',
    },
  },
  {
    key: 'welcome',
    name: 'Welcome',
    about: 'A friendly hello with your promises and a WhatsApp button.',
    content: {
      theme: 'oxblood',
      eyebrow: 'Namaste',
      title: 'Welcome to Serin Charm',
      titleNe: 'सेरिन चार्ममा स्वागत छ',
      text: 'Same-day delivery, try at home, and pay only for what you keep. Questions? Message us anytime.',
      code: '',
      buttonText: 'Chat on WhatsApp',
      buttonLink: 'whatsapp',
      dismissText: 'Just browsing',
      imageMode: 'none',
      image: '',
    },
  },
  {
    key: 'notice',
    name: 'Shop notice',
    about: 'Closed for a festival, late delivery or any other news.',
    content: {
      theme: 'cream',
      eyebrow: 'Notice',
      title: 'Closed on Laxmi Puja',
      titleNe: 'लक्ष्मी पूजाको दिन पसल बन्द',
      text: 'Orders placed today will be delivered the day after. Happy Tihar from all of us!',
      code: '',
      buttonText: 'OK',
      buttonLink: '',
      dismissText: '',
      imageMode: 'none',
      image: '',
    },
  },
];

export const DEFAULT_POPUP: PopupConfig = {
  ...POPUP_TEMPLATES[0].content,
  enabled: false,
  template: POPUP_TEMPLATES[0].key,
  delaySeconds: 2,
  frequency: 'once',
  pages: 'home',
  startsOn: '',
  endsOn: '',
  version: '0',
};

const str = (v: unknown, max: number, fallback = '') => (typeof v === 'string' ? v.trim().slice(0, max) : fallback);
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;
const date = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');

/** Only safe link shapes: site paths, https links, or the WhatsApp keyword. */
export function cleanLink(v: unknown): string {
  const s = str(v, 300);
  if (s === 'whatsapp' || s === '') return s;
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  if (/^https:\/\/[^\s]+$/i.test(s)) return s;
  return '';
}

/** Anything stored (or posted from the editor) → a complete, safe config. */
export function normalizePopup(raw: unknown): PopupConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_POPUP;
  const image = str(r.image, 500);
  return {
    enabled: r.enabled === true,
    template: str(r.template, 40, d.template),
    theme: oneOf(r.theme, POPUP_THEMES.map((t) => t.key), d.theme),
    eyebrow: str(r.eyebrow, 60),
    title: str(r.title, 80, d.title),
    titleNe: str(r.titleNe, 80),
    text: str(r.text, 400),
    code: str(r.code, 24).toUpperCase(),
    buttonText: str(r.buttonText, 40),
    buttonLink: cleanLink(r.buttonLink),
    dismissText: str(r.dismissText, 30),
    imageMode: oneOf(r.imageMode, ['none', 'newest', 'custom'] as const, 'none'),
    image: /^https:\/\//i.test(image) ? image : '',
    delaySeconds: Math.min(Math.max(Math.round(Number(r.delaySeconds) || 0), 0), 30),
    frequency: oneOf(r.frequency, POPUP_FREQUENCIES.map((f) => f.key), d.frequency),
    pages: oneOf(r.pages, ['home', 'all'] as const, d.pages),
    startsOn: date(r.startsOn),
    endsOn: date(r.endsOn),
    version: str(r.version, 20, d.version),
  };
}

/** Today's date in Nepal (UTC+5:45) as YYYY-MM-DD. */
export function nepalToday(nowMs: number): string {
  return new Date(nowMs + 345 * 60_000).toISOString().slice(0, 10);
}

/** Is the pop-up switched on and inside its date window? */
export function popupLive(p: PopupConfig, nowMs: number): boolean {
  if (!p.enabled || !p.title) return false;
  const today = nepalToday(nowMs);
  if (p.startsOn && today < p.startsOn) return false;
  if (p.endsOn && today > p.endsOn) return false;
  return true;
}

/** popupLive() for right now. */
export function popupLiveNow(p: PopupConfig): boolean {
  return popupLive(p, Date.now());
}
