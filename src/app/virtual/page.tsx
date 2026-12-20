import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { getCategories, listRackProducts } from '@/lib/catalog';
import { VirtualShop } from '@/components/shop/virtual/virtual-shop';
import type { VRItem, VRRack } from '@/components/shop/virtual/types';

// Full-screen walk through the shop. Lives outside the (shop) group so the
// regular header and footer don't get in the way.
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Virtual shop',
  description: 'Walk through Serin Charm in Gaighat from your phone and flick through the racks.',
};

type RackProduct = Awaited<ReturnType<typeof listRackProducts>>[number];

const hasPhoto = (p: RackProduct) => !!p.image;

const toItem = (p: RackProduct): VRItem => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  nameNe: p.nameNe,
  price: p.price,
  compareAtPrice: p.compareAtPrice,
  image: p.image,
  images: p.images,
  isNew: p.isNew,
  soldOut: p.soldOut,
  sizes: p.sizes,
  variants: p.variants,
});

export default async function VirtualShopPage() {
  const s = await getSettings();
  const categories = await getCategories();
  const [fresh, latest, ...byCategory] = await Promise.all([
    listRackProducts({ newOnly: true, newArrivalDays: s.newArrivalDays, limit: 8 }),
    listRackProducts({ newArrivalDays: s.newArrivalDays, limit: 8 }),
    ...categories.map((c) => listRackProducts({ categoryId: c.id, newArrivalDays: s.newArrivalDays, limit: 12 })),
  ]);

  // The newest pieces first, then one rack per category. Only pieces with a
  // photo go on a rail: a blank card on a hanger looks broken.
  const racks: VRRack[] = [
    { key: 'new', title: 'New on the rack', titleNe: 'नयाँ आगमन', items: (fresh.filter(hasPhoto).length >= 2 ? fresh : latest).filter(hasPhoto).map(toItem) },
    ...categories.map((c, i) => ({ key: c.id, title: c.name, titleNe: c.nameNe, items: byCategory[i].filter(hasPhoto).map(toItem) })),
  ].filter((r) => r.items.length > 0);

  return (
    <main>
      <h1 className="sr-only">Virtual shop: walk through {s.shopName}</h1>
      <VirtualShop racks={racks} shop={{ name: s.shopName, whatsapp: s.whatsapp, hours: s.hours }} />
    </main>
  );
}
