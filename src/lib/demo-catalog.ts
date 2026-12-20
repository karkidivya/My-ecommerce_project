/**
 * Demo catalog: stock photos for previewing the design before the owner has
 * taken real ones. Used by `npm run db:seed:demo` and `npm run demo:preview`.
 *
 * ⚠ PREVIEW ONLY. These photos are not Serin Charm's stock. Remove them
 *   (`npm run db:demo:remove`) before the shop link goes on Facebook, TikTok
 *   or Instagram: customers expect to receive exactly what the photo shows.
 *
 * Photos are from Pexels and Unsplash (both free for commercial use, no
 * attribution required; https://www.pexels.com/license/,
 * https://unsplash.com/license). `credit` links each one's source page.
 *
 * No database imports here, so the static preview generator can use it.
 */
import type { SizeChart } from '@/lib/db/schema';
import { toPaisa } from '@/lib/utils';

export const DEMO_SLUG_PREFIX = 'demo-';

/** Direct image URL for a Pexels photo id. Size it with `cld()` in src/lib/image.ts. */
export const pexels = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg`;

/**
 * A demo photo id: a number is a Pexels photo id, a string is an Unsplash
 * image path ("photo-…"). Size the URL with `cld()` in src/lib/image.ts.
 */
export type PhotoId = number | string;

export const photoUrl = (id: PhotoId) =>
  typeof id === 'number' ? pexels(id) : `https://images.unsplash.com/${id}`;

export const photoSource = (id: PhotoId) => (typeof id === 'number' ? 'Pexels' : 'Unsplash');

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
  photos: { id: PhotoId; credit: string }[];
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

const menKnit: SizeChart = {
  headers: ['Size', 'Chest', 'Length', 'Sleeve'],
  rows: [
    ['M', '104', '68', '62'],
    ['L', '110', '70', '63'],
    ['XL', '116', '72', '64'],
  ],
};

const womenCoat: SizeChart = {
  headers: ['Size', 'Bust', 'Length', 'Sleeve'],
  rows: [
    ['S', '98', '118', '58'],
    ['M', '103', '120', '59'],
    ['L', '108', '122', '60'],
  ],
};

const lehenga: SizeChart = {
  headers: ['Size', 'Blouse bust', 'Skirt waist', 'Skirt length'],
  rows: [
    ['S', '86', '71', '104'],
    ['M', '91', '76', '106'],
    ['L', '96', '81', '106'],
  ],
};

const womenJeans: SizeChart = {
  headers: ['Size', 'Waist', 'Hip', 'Length'],
  rows: [
    ['26', '66', '90', '104'],
    ['28', '71', '95', '105'],
    ['30', '76', '100', '106'],
    ['32', '81', '105', '107'],
  ],
};

const saree: SizeChart = {
  headers: ['Size', 'Saree length', 'Width', 'Blouse piece'],
  rows: [['Free', '550', '112', '80']],
};

// ─── Products ───────────────────────────────────────────────────────────────

const P = 'https://www.pexels.com/photo/';
const U = 'https://unsplash.com/photos/';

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
  // ─── Unsplash photos (added 2026-12-20) ───────────────────────────────────
  // The first three replace the photo-less starter products from seed.ts.
  {
    slug: 'demo-white-floral-kurta-set',
    name: 'White Floral Kurta Set',
    nameNe: 'सेतो फूलबुट्टे कुर्ता सेट',
    category: 'kurta-ethnic',
    price: toPaisa(2450),
    compareAtPrice: toPaisa(2850),
    description:
      'Soft white kurta with block-printed pink florals and a green-trimmed neckline, with matching straight pants. Fresh, light and easy for daily wear or a day out.',
    fabric: 'Pure cotton · gentle hand wash, dry in shade',
    sizeChart: womenKurta,
    variants: [
      ['S', 'White floral', '#f4efe6', 2], ['M', 'White floral', '#f4efe6', 3], ['L', 'White floral', '#f4efe6', 2], ['XL', 'White floral', '#f4efe6', 1],
    ],
    photos: [{ id: 'photo-1745313452052-0e4e341f326c', credit: `${U}Yci8aYzkjpk` }],
    daysAgo: 3,
  },
  {
    slug: 'demo-grandad-collar-shirt',
    name: 'Grandad-collar Cotton Shirt',
    nameNe: 'गोलो कलर सुती सर्ट',
    category: 'men',
    price: toPaisa(1650),
    compareAtPrice: null,
    description:
      'Off-white shirt with a collarless band neck and a relaxed fit. Wear it tucked into trousers or loose over jeans.',
    fabric: 'Cotton-linen blend · machine wash cold, iron damp',
    sizeChart: menShirt,
    variants: [
      ['S', 'Off-white', '#efeae0', 1], ['M', 'Off-white', '#efeae0', 3], ['L', 'Off-white', '#efeae0', 3], ['XL', 'Off-white', '#efeae0', 2],
    ],
    photos: [{ id: 'photo-1610035108052-74195fc6a986', credit: `${U}A9kqKq6EAEo` }],
    daysAgo: 14,
  },
  {
    slug: 'demo-rust-chunky-cardigan',
    name: 'Rust Chunky Cardigan',
    nameNe: 'खैरो रातो ऊनी कार्डिगन',
    category: 'winter',
    price: toPaisa(2200),
    compareAtPrice: null,
    description:
      'Thick open-front cardigan in a warm rust red. Throw it over a top or kurti on cold mornings.',
    fabric: 'Acrylic-wool blend · hand wash cold, dry flat',
    sizeChart: womenKnit,
    variants: [['S', 'Rust', '#b4492c', 2], ['M', 'Rust', '#b4492c', 3], ['L', 'Rust', '#b4492c', 1]],
    photos: [{ id: 'photo-1631669991586-0465d15a41f5', credit: `${U}7ZXwccnFcBg` }],
    daysAgo: 6,
  },
  {
    slug: 'demo-cream-kurta-men',
    name: "Men's Cream Cotton Kurta",
    nameNe: 'क्रिम सुती कुर्ता',
    category: 'kurta-ethnic',
    price: toPaisa(1950),
    compareAtPrice: null,
    description:
      'Long cream kurta with a band collar and fine piping on the placket. Pairs with white pajama for pujas and weddings.',
    fabric: 'Cotton · machine wash cold, iron on medium',
    sizeChart: menKurta,
    variants: [['M', 'Cream', '#efe6d2', 2], ['L', 'Cream', '#efe6d2', 3], ['XL', 'Cream', '#efe6d2', 1]],
    photos: [{ id: 'photo-1785613590016-f95a5c5f2c72', credit: `${U}MggvYLTGwgc` }],
    daysAgo: 9,
  },
  {
    slug: 'demo-black-kurta-men',
    name: "Men's Black Kurta",
    nameNe: 'कालो कुर्ता',
    category: 'kurta-ethnic',
    price: toPaisa(1850),
    compareAtPrice: null,
    description:
      'Classic black kurta with a mandarin collar and button placket. Sharp for evening functions, easy with jeans.',
    fabric: 'Cotton slub · machine wash cold, dark colours separately',
    sizeChart: menKurta,
    variants: [['S', 'Black', '#1b1b1b', 1], ['M', 'Black', '#1b1b1b', 2], ['L', 'Black', '#1b1b1b', 2], ['XL', 'Black', '#1b1b1b', 1]],
    photos: [{ id: 'photo-1793984386566-6c1e2898a072', credit: `${U}TqUpVPNqM-g` }],
    daysAgo: 20,
  },
  {
    slug: 'demo-royal-blue-pathani-suit',
    name: 'Royal Blue Pathani Suit',
    nameNe: 'निलो पठानी सुट',
    category: 'kurta-ethnic',
    price: toPaisa(3400),
    compareAtPrice: toPaisa(3800),
    description:
      'Royal blue pathani kurta with a shirt collar and matching salwar. A bold, smart choice for Dashain, Eid and weddings.',
    fabric: 'Cotton blend · machine wash gentle',
    sizeChart: menKurta,
    variants: [['M', 'Royal blue', '#1f4fa3', 2], ['L', 'Royal blue', '#1f4fa3', 2], ['XL', 'Royal blue', '#1f4fa3', 1]],
    photos: [{ id: 'photo-1770359993283-a2c2f386584e', credit: `${U}sLRFg-VC2FY` }],
    daysAgo: 2,
  },
  {
    slug: 'demo-red-kurta-printed-dupatta',
    name: 'Red Kurta Set with Printed Dupatta',
    nameNe: 'रातो कुर्ता र छापा दोपट्टा',
    category: 'kurta-ethnic',
    price: toPaisa(2750),
    compareAtPrice: toPaisa(3100),
    description:
      'Bright red kurta with a mirror-work yoke, matching pants and a soft printed dupatta. Made for Teej and family celebrations.',
    fabric: 'Rayon kurta, cotton-mul dupatta · gentle hand wash',
    sizeChart: womenKurta,
    variants: [['M', 'Red', '#c8102e', 2], ['L', 'Red', '#c8102e', 2], ['XL', 'Red', '#c8102e', 2], ['XXL', 'Red', '#c8102e', 1]],
    photos: [{ id: 'photo-1759840278381-bf7d5e332050', credit: `${U}c07j-zSHezM` }],
    daysAgo: 4,
  },
  {
    slug: 'demo-printed-shirt-kurti',
    name: 'Printed Shirt-collar Kurti',
    nameNe: 'छापा कलर कुर्ती',
    category: 'women',
    price: toPaisa(1550),
    compareAtPrice: null,
    description:
      'Cheerful turquoise-and-coral print kurti with a shirt collar and half placket. Office-ready with trousers, relaxed with jeans.',
    fabric: '100% cotton · machine wash cold',
    sizeChart: womenKurta,
    variants: [['S', 'Turquoise print', '#3fb6b0', 2], ['M', 'Turquoise print', '#3fb6b0', 3], ['L', 'Turquoise print', '#3fb6b0', 2]],
    photos: [{ id: 'photo-1769063382706-8156b3b33eac', credit: `${U}P9g4Wb6z5ZE` }],
    daysAgo: 11,
  },
  {
    slug: 'demo-blush-pink-lehenga',
    name: 'Blush Pink Embroidered Lehenga',
    nameNe: 'गुलाबी बुट्टेदार लेहेंगा',
    category: 'women',
    price: toPaisa(18500),
    compareAtPrice: null,
    description:
      'Soft blush lehenga with sequin and thread work all over, matching blouse and a net dupatta. For weddings, receptions and engagements.',
    fabric: 'Net and georgette with embroidery · dry clean only',
    sizeChart: lehenga,
    variants: [['S', 'Blush pink', '#e7b9b9', 1], ['M', 'Blush pink', '#e7b9b9', 1], ['L', 'Blush pink', '#e7b9b9', 1]],
    photos: [{ id: 'photo-1794893552686-6dcb717f20df', credit: `${U}gUDW82ZWkvA` }],
    daysAgo: 7,
  },
  {
    slug: 'demo-mustard-maroon-lehenga',
    name: 'Mustard & Maroon Bridal Lehenga',
    nameNe: 'पहेँलो-मरुन दुलही लेहेंगा',
    category: 'women',
    price: toPaisa(22000),
    compareAtPrice: toPaisa(24500),
    description:
      'Rich mustard lehenga with heavy zari embroidery and a maroon velvet dupatta. A statement piece for the wedding day or mehendi.',
    fabric: 'Silk blend with zari work, velvet dupatta · dry clean only',
    sizeChart: lehenga,
    variants: [['M', 'Mustard', '#d39a2b', 1], ['L', 'Mustard', '#d39a2b', 1]],
    photos: [{ id: 'photo-1767955694884-d4bf352c23c2', credit: `${U}unFmQCqV8Ow` }],
    daysAgo: 16,
  },
  {
    slug: 'demo-bottle-green-silk-saree',
    name: 'Bottle Green Silk Saree',
    nameNe: 'हरियो रेशमी साडी',
    category: 'women',
    price: toPaisa(4200),
    compareAtPrice: null,
    description:
      'Deep green silk-blend saree with a woven gold border. Lovely for Teej, pujas and festivals. Blouse piece included.',
    fabric: 'Art silk with zari border · dry clean only',
    sizeChart: saree,
    variants: [['', 'Bottle green', '#1f5a3c', 2]],
    photos: [{ id: 'photo-1770838447151-05a876cdee3d', credit: `${U}ws388aWhWwM` }],
    daysAgo: 1,
  },
  {
    slug: 'demo-pink-salwar-suit',
    name: 'Pink Salwar Suit',
    nameNe: 'गुलाबी सलवार कुर्ता',
    category: 'women',
    price: toPaisa(2300),
    compareAtPrice: null,
    description:
      'Pretty pink salwar suit with a matching dupatta. Comfortable for everyday wear and smart enough for visiting relatives.',
    fabric: 'Cotton blend · machine wash gentle',
    sizeChart: womenKurta,
    variants: [['S', 'Pink', '#f0a7bd', 2], ['M', 'Pink', '#f0a7bd', 3], ['L', 'Pink', '#f0a7bd', 2], ['XL', 'Pink', '#f0a7bd', 1]],
    photos: [{ id: 'photo-1790499401365-24d8268efe7f', credit: `${U}gxoLInsDPpo` }],
    daysAgo: 13,
  },
  {
    slug: 'demo-side-slit-flared-jeans',
    name: 'Side-slit Flared Jeans',
    nameNe: 'छेउ खुला फ्लेयर जिन्स',
    category: 'women',
    price: toPaisa(2100),
    compareAtPrice: null,
    description:
      'Mid-blue flared jeans with a high waist and side slits at the hem. Looks great with a short kurti or a fitted top.',
    fabric: 'Cotton denim with a little stretch · wash inside out, cold',
    sizeChart: womenJeans,
    variants: [['26', 'Mid blue', '#4a6f9c', 1], ['28', 'Mid blue', '#4a6f9c', 2], ['30', 'Mid blue', '#4a6f9c', 2], ['32', 'Mid blue', '#4a6f9c', 1]],
    photos: [{ id: 'photo-1578693082747-50c396cacd81', credit: `${U}GycfRBqs-O4` }],
    daysAgo: 22,
  },
  {
    slug: 'demo-washed-denim-jacket',
    name: 'Washed Denim Jacket',
    nameNe: 'डेनिम ज्याकेट',
    category: 'men',
    price: toPaisa(2800),
    compareAtPrice: null,
    description:
      'Classic mid-wash denim jacket with chest pockets. An all-season layer over a tee or a hoodie.',
    fabric: 'Cotton denim · wash inside out, cold',
    sizeChart: jacket,
    variants: [['M', 'Mid wash', '#4b6e8f', 2], ['L', 'Mid wash', '#4b6e8f', 2], ['XL', 'Mid wash', '#4b6e8f', 1]],
    photos: [{ id: 'photo-1555583743-991174c11425', credit: `${U}1QOsJGbNIgk` }],
    daysAgo: 28,
  },
  {
    slug: 'demo-grey-pullover-hoodie',
    name: 'Grey Pullover Hoodie',
    nameNe: 'खैरो हुडी',
    category: 'winter',
    price: toPaisa(1800),
    compareAtPrice: null,
    description:
      'Soft fleece-lined hoodie in heather grey with a roomy hood. Easy everyday warmth for winter evenings.',
    fabric: 'Cotton-poly fleece · machine wash cold',
    sizeChart: menKnit,
    variants: [['M', 'Heather grey', '#9a9ea3', 3], ['L', 'Heather grey', '#9a9ea3', 3], ['XL', 'Heather grey', '#9a9ea3', 2]],
    photos: [{ id: 'photo-1556821840-3a63f95609a7', credit: `${U}a_KC8ocB650` }],
    daysAgo: 5,
  },
  {
    slug: 'demo-black-puffer-jacket',
    name: 'Black Puffer Jacket',
    nameNe: 'कालो पफर ज्याकेट',
    category: 'winter',
    price: toPaisa(4500),
    compareAtPrice: toPaisa(5200),
    description:
      'Glossy black puffer with a high collar and hood. Seriously warm for bike rides and cold winter nights.',
    fabric: 'Nylon shell, polyester fill · hand wash cold',
    sizeChart: jacket,
    variants: [['M', 'Black', '#141414', 2], ['L', 'Black', '#141414', 2], ['XL', 'Black', '#141414', 1]],
    photos: [{ id: 'photo-1769689387719-f11faac08cbe', credit: `${U}ahej-5EjHgw` }],
    daysAgo: 3,
  },
  {
    slug: 'demo-long-puffer-coat',
    name: "Women's Long Puffer Coat",
    nameNe: 'लामो पफर कोट',
    category: 'winter',
    price: toPaisa(5800),
    compareAtPrice: null,
    description:
      'Knee-length quilted puffer coat with a tie belt. Wraps you in warmth from shoulders to knees.',
    fabric: 'Polyester shell and fill · hand wash cold',
    sizeChart: womenCoat,
    variants: [['S', 'Black', '#141414', 1], ['M', 'Black', '#141414', 2], ['L', 'Black', '#141414', 1]],
    photos: [{ id: 'photo-1611025504703-8c143abe6996', credit: `${U}1CQ10de2cRU` }],
    daysAgo: 10,
  },
  {
    slug: 'demo-fringed-wool-shawl',
    name: 'Fringed Woollen Shawl',
    nameNe: 'ऊनी सल',
    category: 'winter',
    price: toPaisa(1400),
    compareAtPrice: null,
    description:
      'Large charcoal shawl with long fringes. Drape it over a kurta or coat on chilly days. Free size.',
    fabric: 'Wool blend · dry clean or gentle hand wash',
    sizeChart: null,
    variants: [['', 'Charcoal', '#3b3b3b', 4]],
    photos: [{ id: 'photo-1759405755887-7cf0dcbf4265', credit: `${U}p4gQf-EHVTg` }],
    daysAgo: 19,
  },
  {
    slug: 'demo-cream-knit-cardigan',
    name: 'Cream Ribbed Cardigan',
    nameNe: 'क्रिम कार्डिगन',
    category: 'winter',
    price: toPaisa(1950),
    compareAtPrice: null,
    description:
      'Fitted ribbed cardigan in soft cream with pearl-look buttons. Pretty buttoned up or open over a dress.',
    fabric: 'Acrylic-cotton blend · hand wash cold, dry flat',
    sizeChart: womenKnit,
    variants: [['S', 'Cream', '#e8dcc6', 2], ['M', 'Cream', '#e8dcc6', 2], ['L', 'Cream', '#e8dcc6', 1]],
    photos: [{ id: 'photo-1793656546234-70fb4a35fc76', credit: `${U}C2pDc3a95ro` }],
    daysAgo: 8,
  },
  {
    slug: 'demo-rust-turtleneck-sweater',
    name: 'Rust Turtleneck Sweater',
    nameNe: 'टर्टलनेक स्विटर',
    category: 'winter',
    price: toPaisa(1750),
    compareAtPrice: null,
    description:
      'Cosy cable-knit turtleneck in burnt orange. Keeps your neck warm without a scarf.',
    fabric: 'Acrylic-wool blend · hand wash cold, dry flat',
    sizeChart: menKnit,
    variants: [['M', 'Rust', '#b4492c', 2], ['L', 'Rust', '#b4492c', 2], ['XL', 'Rust', '#b4492c', 1]],
    photos: [{ id: 'photo-1608975321561-176c1b187d24', credit: `${U}PDYZhY24BSU` }],
    daysAgo: 24,
  },
];
