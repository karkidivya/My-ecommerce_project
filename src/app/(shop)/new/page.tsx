import type { Metadata } from 'next';
import Link from 'next/link';
import { getSettings } from '@/lib/settings';
import { listProducts } from '@/lib/catalog';
import { ProductGrid } from '@/components/shop/product-card';
import { Ne } from '@/components/shop/ne';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'New Arrivals' };

export default async function NewPage() {
  const s = await getSettings();
  const products = await listProducts({ newOnly: true, newArrivalDays: s.newArrivalDays });

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
      <p className="eyebrow">Fresh this season</p>
      <h1 className="mt-1 text-4xl">
        New Arrivals <Ne className="text-lg">नयाँ आगमन</Ne>
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        New designs land every 2–3 weeks in small quantities. When a size is gone, it’s usually gone for good.
      </p>
      <div className="mt-8">
        {products.length > 0 ? (
          <ProductGrid products={products} priorityCount={2} />
        ) : (
          <div className="py-16 text-center">
            <p className="text-muted-foreground">The next drop is on its way.</p>
            <Link href="/shop" className="mt-4 inline-block border-b border-foreground pb-0.5 text-sm">
              Browse everything in stock
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
