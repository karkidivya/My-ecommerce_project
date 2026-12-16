import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { getZones } from '@/lib/catalog';
import { CheckoutForm } from './checkout-form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Your bag', robots: { index: false } };

export default async function BagPage() {
  const [s, zones] = await Promise.all([getSettings(), getZones()]);
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
      <h1 className="text-4xl">
        Your bag <span lang="ne" className="font-sans text-base text-muted-foreground">तपाईंको झोला</span>
      </h1>
      <CheckoutForm
        zones={zones.map((z) => ({ id: z.id, name: z.name, nameNe: z.nameNe, fee: z.fee, eta: z.eta, status: z.status }))}
        freeDeliveryAbove={s.freeDeliveryAbove * 100}
        tryAtHomeMaxItems={s.tryAtHomeMaxItems}
        phone={s.phone}
      />
    </div>
  );
}
