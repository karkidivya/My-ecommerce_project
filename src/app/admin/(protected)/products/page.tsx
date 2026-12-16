import Link from 'next/link';
import { asc, desc } from 'drizzle-orm';
import { Plus } from 'lucide-react';
import { db } from '@/lib/db';
import { products, productVariants } from '@/lib/db/schema';
import { getSettings } from '@/lib/settings';
import { isNewProduct } from '@/lib/catalog';
import { cld } from '@/lib/image';
import { formatPrice } from '@/lib/utils';
import { Flash, PageTitle } from '@/components/admin/form';

export const dynamic = 'force-dynamic';

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const [s, rows] = await Promise.all([
    getSettings(),
    db.query.products.findMany({
      with: { variants: { orderBy: [asc(productVariants.sortOrder)] }, category: true },
      orderBy: [desc(products.createdAt)],
    }),
  ]);

  return (
    <div>
      <PageTitle
        action={
          <Link href="/admin/products/new" className="inline-flex h-9 items-center gap-1.5 bg-foreground px-3 text-sm text-background">
            <Plus className="h-4 w-4" /> Add product
          </Link>
        }
      >
        Products
      </PageTitle>
      <Flash ok={ok} />

      {rows.length === 0 ? (
        <p className="rounded-sm border bg-card p-8 text-center text-sm text-muted-foreground">
          No products yet. Add your first design!
        </p>
      ) : (
        <ul className="divide-y rounded-sm border bg-card">
          {rows.map((p) => {
            const stock = p.variants.reduce((t, v) => t + v.stock, 0);
            return (
              <li key={p.id}>
                <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 p-3 hover:bg-secondary/50">
                  <div className="h-16 w-12 shrink-0 overflow-hidden rounded-sm bg-secondary">
                    {p.images[0] && <img src={cld(p.images[0], 120)} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatPrice(p.price)} · {p.category?.name ?? 'No category'}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1 text-[11px]">
                      {!p.isActive && <span className="rounded-sm bg-muted px-1.5 py-0.5">Hidden</span>}
                      {isNewProduct(p, s.newArrivalDays) && <span className="rounded-sm bg-foreground px-1.5 py-0.5 text-background">New</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={stock === 0 ? 'font-medium text-destructive' : stock <= 3 ? 'font-medium text-amber-700' : 'font-medium'}>
                      {stock}
                    </p>
                    <p className="text-[11px] text-muted-foreground">in stock</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
