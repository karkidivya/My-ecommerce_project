import type { Metadata } from 'next';
import Link from 'next/link';
import { getSettings } from '@/lib/settings';
import { getCategories, listProducts } from '@/lib/catalog';
import { ProductGrid } from '@/components/shop/product-card';
import { Ne } from '@/components/shop/ne';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}): Promise<Metadata> {
  const { c } = await searchParams;
  const cat = c ? (await getCategories()).find((x) => x.slug === c) : undefined;
  return { title: cat ? cat.name : 'Shop all clothing' };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const [s, categories] = await Promise.all([getSettings(), getCategories()]);
  const active = c ? categories.find((x) => x.slug === c) : undefined;
  const products = await listProducts({ categoryId: active?.id, newArrivalDays: s.newArrivalDays });

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
      <h1 className="text-4xl">
        {active ? active.name : 'All clothing'}{' '}
        {active?.nameNe && <Ne className="text-lg">{active.nameNe}</Ne>}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {products.length} {products.length === 1 ? 'piece' : 'pieces'}
      </p>

      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip href="/shop" active={!active}>All</Chip>
        {categories.map((cat) => (
          <Chip key={cat.id} href={`/shop?c=${cat.slug}`} active={active?.id === cat.id}>
            {cat.name}
          </Chip>
        ))}
      </div>

      <div className="mt-6">
        {products.length > 0 ? (
          <ProductGrid products={products} priorityCount={2} />
        ) : (
          <p className="py-16 text-center text-muted-foreground">
            Nothing here right now — new designs arrive every 2–3 weeks.
          </p>
        )}
      </div>
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        'shrink-0 border px-4 py-2 text-xs tracking-wide',
        active ? 'border-foreground bg-foreground text-background' : 'bg-card'
      )}
    >
      {children}
    </Link>
  );
}
