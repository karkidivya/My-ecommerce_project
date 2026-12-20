/**
 * Demo catalog: stock photos for previewing the design before the owner has
 * taken real ones. Used by `npm run db:seed:demo` and `npm run demo:preview`.
 *
 * ⚠ PREVIEW ONLY. These photos are not Serin Charm's stock. Remove them
 *   (`npm run db:demo:remove`) before the shop link goes on Facebook, TikTok
 *   or Instagram: customers expect to receive exactly what the photo shows.
 *
 * Photos are from Pexels (free for commercial use, no attribution required;
 * https://www.pexels.com/license/). `credit` links each one's source page.
 *
 * No database imports here, so the static preview generator can use it.
 */
import type { SizeChart } from '@/lib/db/schema';
import { toPaisa } from '@/lib/utils';

export const DEMO_SLUG_PREFIX = 'demo-';

/** Direct image URL for a Pexels photo id. Size it with `cld()` in src/lib/image.ts. */
export const pexels = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg`;

export type DemoCategory = 'women' | 'men' | 'kurta-ethnic' | 'winter';

export interface DemoProduct {
  slug: string; // always starts with DEMO_SLUG_PREFIX
  name: string;
  nameNe: string;
  category: DemoCategory;
  price: number; // paisa
  compareAtPrice: number | null; // paisa
  description: string;
  fabric: string;
  sizeChart: SizeChart | null;
  /** [size, colour, hex, stock]. Size '' = free size. */
  variants: [string, string, string, number][];
  photos: { id: number; credit: string }[];
  /** How long ago it "arrived", so New Arrivals and older stock both show. */
  daysAgo: number;
}

// ─── Size charts (garment measurements, cm) ─────────────────────────────────

const womenKurta: SizeChart = {
  headers: ['Size', 'Bust', 'Waist', 'Hip', 'Length'],
  rows: [
    ['S', '86', '76', '96', '112'],
    ['M', '91', '81', '101', '114'],
    ['L', '96', '86', '106', '116'],
    ['XL', '101', '91', '111', '118'],
    ['XXL', '106', '96', '116', '118'],
  ],
};

const menKurta: SizeChart = {
  headers: ['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'],
  rows: [
    ['S', '96', '100', '43', '60'],
    ['M', '102', '102', '45', '61'],
    ['L', '108', '104', '47', '62'],
    ['XL', '114', '106', '49', '63'],
  ],
};

const menShirt: SizeChart = {
  headers: ['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'],
  rows: [
    ['S', '98', '70', '43', '61'],
    ['M', '104', '72', '45', '62'],
    ['L', '110', '74', '47', '63'],
    ['XL', '116', '76', '49', '64'],
  ],
};

const jacket: SizeChart = {
  headers: ['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'],
  rows: [
    ['M', '108', '68', '46', '63'],
    ['L', '114', '70', '48', '64'],
    ['XL', '120', '72', '50', '65'],
  ],
};

const womenKnit: SizeChart = {
  headers: ['Size', 'Bust', 'Length', 'Sleeve'],
  rows: [
    ['S', '96', '56', '55'],
    ['M', '101', '58', '56'],
    ['L', '106', '60', '57'],
  ],
};

const saree: SizeChart = {
  headers: ['Size', 'Saree length', 'Width', 'Blouse piece'],
  rows: [['Free', '550', '112', '80']],
};

// ─── Products ───────────────────────────────────────────────────────────────

const P = 'https://www.pexels.com/photo/';

export const DEMO_PRODUCTS: DemoProduct[] = [
  {
    slug: 'demo-chikankari-kurta-set',
    name: 'Chikankari Cotton Kurta Set',
    nameNe: 'चिकनकारी कुर्ता सेट',
    category: 'kurta-ethnic',
    price: toPaisa(2650),
    compareAtPrice: toPaisa(2950),
    description:
      'Hand-embroidered chikankari kurta with matching straight pants. Light and breathable for warm days, smart enough for a puja or a wedding lunch.',
    fabric: 'Pure cotton · gentle hand wash, dry in shade',
    sizeChart: womenKurta,
    variants: [
      ['S', 'White', '#f7f5ef', 2], ['M', 'White', '#f7f5ef', 3], ['L', 'White', '#f7f5ef', 2], ['XL', 'White', '#f7f5ef', 1], ['XXL', 'White', '#f7f5ef', 0],
    ],
    photos: [{ id: 28512776, credit: `${P}elegant-chikankari-kurti-fashion-in-lucknow-28512776/` }],
    daysAgo: 2,
  },
  {
    slug: 'demo-red-embroidered-kurta-set',
    name: 'Red Embroidered Kurta Set with Dupatta',
    nameNe: 'रातो बुट्टेदार कुर्ता सेट',
    category: 'kurta-ethnic',
    price: toPaisa(3200),
    compareAtPrice: null,
    description:
      'Festive red kurta with thread and mirror embroidery, matching pants and a sheer dupatta. Made for Tihar, weddings and family visits.',
    fabric: 'Rayon kurta, georgette dupatta · dry clean or gentle hand wash',
    sizeChart: womenKurta,
    variants: [
      ['S', 'Red', '#c8102e', 1], ['M', 'Red', '#c8102e', 2], ['L', 'Red', '#c8102e', 2], ['XL', 'Red', '#c8102e', 1],
    ],
    photos: [{ id: 9286143, credit: `${P}a-woman-posing-in-a-saree-9286143/` }],
    daysAgo: 5,
  },
  {
    slug: 'demo-blue-printed-kurti',
    name: 'Blue Block-print Kurti',
    nameNe: 'निलो छापा कुर्ती',
    category: 'women',
    price: toPaisa(1450),
    compareAtPrice: null,
    description:
      'Everyday cotton kurti with an indigo block print and three-quarter sleeves. Pairs with leggings, palazzo or jeans.',
    fabric: '100% cotton · machine wash cold, colour may bleed in first wash',
    sizeChart: womenKurta,
    variants: [
      ['S', 'Indigo', '#3b5b8c', 3], ['M', 'Indigo', '#3b5b8c', 4], ['L', 'Indigo', '#3b5b8c', 3], ['XL', 'Indigo', '#3b5b8c', 2],
    ],
    photos: [
      { id: 39287856, credit: `${P}serene-outdoor-portrait-of-woman-in-blue-kurti-39287856/` },
      { id: 39287861, credit: `${P}elegant-woman-in-blue-kurti-by-lake-39287861/` },
    ],
    daysAgo: 8,
  },
  {
    slug: 'demo-pink-georgette-saree',
    name: 'Pink Georgette Saree',
    nameNe: 'गुलाबी जर्जेट साडी',
    category: 'women',
    price: toPaisa(2850),
    compareAtPrice: null,
    description:
      'Flowing plain georgette saree in a bright rani pink. Light to drape and easy to carry all day. Comes with an unstitched blouse piece.',
    fabric: 'Georgette · dry clean recommended',
    sizeChart: saree,
    variants: [['', 'Rani pink', '#d6457a', 2], ['', 'Peacock blue', '#1f6f8b', 1]],
    photos: [{ id: 13679117, credit: `${P}a-woman-in-pink-sari-standing-and-posing-13679117/` }],
    daysAgo: 12,
  },
  {
    slug: 'demo-wine-silk-saree',
    name: 'Wine Silk Saree',
    nameNe: 'मरुन रेशमी साडी',
    category: 'women',
    price: toPaisa(4500),
    compareAtPrice: toPaisa(5200),
    description:
      'Soft silk-blend saree in deep wine with a woven zari border. A rich colour for weddings and Teej. Blouse piece included.',
    fabric: 'Art silk with zari border · dry clean only',
    sizeChart: saree,
    variants: [['', 'Wine', '#6d1a36', 1]],
    photos: [{ id: 18936855, credit: `${P}woman-in-traditional-clothing-18936855/` }],
    daysAgo: 30,
  },
  {
    slug: 'demo-navy-cotton-kurta',
    name: "Men's Navy Cotton Kurta",
    nameNe: 'नेभी सुती कुर्ता',
    category: 'kurta-ethnic',
    price: toPaisa(1850),
    compareAtPrice: null,
    description:
      'Simple long kurta with a band collar and hidden placket. Wear it with white pajama for Dashain, or with jeans on an ordinary day.',
    fabric: 'Cotton slub · machine wash cold',
    sizeChart: menKurta,
    variants: [
      ['S', 'Navy', '#1f2d4d', 1], ['M', 'Navy', '#1f2d4d', 3], ['L', 'Navy', '#1f2d4d', 3], ['XL', 'Navy', '#1f2d4d', 2],
    ],
    photos: [{ id: 16911729, credit: `${P}young-man-wearing-a-kurta-and-standing-in-front-of-a-mausoleum-16911729/` }],
    daysAgo: 26,
  },
  {
    slug: 'demo-white-kurta-pajama',
    name: 'White Kurta Pajama Set',
    nameNe: 'सेतो कुर्ता सुरुवाल',
    category: 'kurta-ethnic',
    price: toPaisa(2400),
    compareAtPrice: null,
    description:
      'Crisp white kurta with matching straight pajama. A clean classic for pujas, weddings and Eid.',
    fabric: 'Cotton blend · machine wash, iron on medium',
    sizeChart: menKurta,
    variants: [
      ['M', 'White', '#ffffff', 2], ['L', 'White', '#ffffff', 2], ['XL', 'White', '#ffffff', 1],
    ],
    photos: [{ id: 40366336, credit: `${P}man-in-traditional-white-kurta-standing-confidently-40366336/` }],
    daysAgo: 40,
  },
  {
    slug: 'demo-rose-jacquard-festive-kurta',
    name: 'Rose Jacquard Festive Kurta',
    nameNe: 'गुलाबी चाडपर्व कुर्ता',
    category: 'kurta-ethnic',
    price: toPaisa(3800),
    compareAtPrice: null,
    description:
      'Tone-on-tone jacquard kurta in dusty rose with fabric buttons and a pocket square. For weddings and receptions.',
    fabric: 'Poly-silk jacquard · dry clean only',
    sizeChart: menKurta,
    variants: [
      ['M', 'Dusty rose', '#d8b4b8', 1], ['L', 'Dusty rose', '#d8b4b8', 2], ['XL', 'Dusty rose', '#d8b4b8', 0],
    ],
    photos: [
      { id: 35542190, credit: `${P}stylish-man-in-traditional-indian-kurta-35542190/` },
      { id: 35542192, credit: `${P}young-man-in-traditional-indian-kurta-outdoors-35542192/` },
    ],
    daysAgo: 4,
  },
  {
    slug: 'demo-band-collar-shirt',
    name: 'Band-collar Cotton Shirt',
    nameNe: 'बन्द कलर सर्ट',
    category: 'men',
    price: toPaisa(1450),
    compareAtPrice: null,
    description:
      'Relaxed shirt with a mandarin collar and contrast buttons. Smart enough for the office, easy enough for the weekend.',
    fabric: '100% cotton · machine wash cold',
    sizeChart: menShirt,
    variants: [
      ['S', 'White', '#ffffff', 2], ['M', 'White', '#ffffff', 4], ['L', 'White', '#ffffff', 3], ['XL', 'White', '#ffffff', 1],
      ['S', 'Sky blue', '#a9c6e0', 0], ['M', 'Sky blue', '#a9c6e0', 2], ['L', 'Sky blue', '#a9c6e0', 2], ['XL', 'Sky blue', '#a9c6e0', 1],
    ],
    photos: [{ id: 28710332, credit: `${P}fashionable-young-man-in-white-shirt-portrait-28710332/` }],
    daysAgo: 35,
  },
  {
    slug: 'demo-sherpa-trucker-jacket',
    name: 'Sherpa-lined Trucker Jacket',
    nameNe: 'फर भएको ज्याकेट',
    category: 'men',
    price: toPaisa(3200),
    compareAtPrice: toPaisa(3600),
    description:
      'Brown cord-look trucker jacket with a warm fleece collar and lining. Layer it over a tee or a sweater in winter.',
    fabric: 'Polyester outer, sherpa fleece lining · hand wash cold',
    sizeChart: jacket,
    variants: [
      ['M', 'Brown', '#5a4334', 2], ['L', 'Brown', '#5a4334', 2], ['XL', 'Brown', '#5a4334', 1],
    ],
    photos: [{ id: 13132721, credit: `${P}a-man-wearing-a-jacket-13132721/` }],
    daysAgo: 10,
  },
  {
    slug: 'demo-navy-quilted-jacket',
    name: 'Navy Quilted Jacket',
    nameNe: 'नेभी क्विल्टेड ज्याकेट',
    category: 'winter',
    price: toPaisa(2900),
    compareAtPrice: null,
    description:
      'Light diamond-quilted jacket with a stand collar and zip pockets. Warm without the bulk, for cold mornings and evening rides.',
    fabric: 'Nylon shell, polyester fill · machine wash gentle',
    sizeChart: jacket,
    variants: [
      ['M', 'Navy', '#1d2a44', 0], ['L', 'Navy', '#1d2a44', 0], ['XL', 'Navy', '#1d2a44', 0],
    ],
    photos: [{ id: 15080182, credit: `${P}man-in-jacket-15080182/` }],
    daysAgo: 45,
  },
  {
    slug: 'demo-mustard-knit-sweater',
    name: 'Mustard Chunky Knit Sweater',
    nameNe: 'पहेँलो ऊनी स्विटर',
    category: 'winter',
    price: toPaisa(1650),
    compareAtPrice: null,
    description:
      'Thick, cosy rib-knit sweater with a relaxed fit and dropped shoulders. A warm pop of colour for Udayapur winter mornings.',
    fabric: 'Acrylic-wool blend · hand wash cold, dry flat',
    sizeChart: womenKnit,
    variants: [
      ['S', 'Mustard', '#c99a2e', 2], ['M', 'Mustard', '#c99a2e', 3], ['L', 'Mustard', '#c99a2e', 2],
      ['S', 'Maroon', '#6b2333', 1], ['M', 'Maroon', '#6b2333', 2], ['L', 'Maroon', '#6b2333', 0],
    ],
    photos: [{ id: 2146373, credit: `${P}woman-wearing-brown-knit-sweater-2146373/` }],
    daysAgo: 1,
  },
  {
    slug: 'demo-beige-button-cardigan',
    name: 'Beige Button Cardigan',
    nameNe: 'बेज कार्डिगन',
    category: 'winter',
    price: toPaisa(1850),
    compareAtPrice: null,
    description:
      'Soft V-neck cardigan with ribbed cuffs. Wear it open over a kurti, or buttoned up on its own.',
    fabric: 'Acrylic-cotton blend · hand wash cold, dry flat',
    sizeChart: womenKnit,
    variants: [
      ['S', 'Oatmeal', '#d8cbb3', 2], ['M', 'Oatmeal', '#d8cbb3', 3], ['L', 'Oatmeal', '#d8cbb3', 1],
    ],
    photos: [{ id: 11446773, credit: `${P}a-woman-wearing-a-knitted-sweater-looking-outside-a-window-11446773/` }],
    daysAgo: 18,
  },
];
