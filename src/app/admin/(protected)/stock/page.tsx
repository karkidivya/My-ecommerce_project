import Link from 'next/link';
import { asc, desc } from 'drizzle-orm';
import { db } from '@/lib/db';
import { products, productVariants } from '@/lib/db/schema';
import { cld } from '@/lib/image';
import { cn, variantLabel } from '@/lib/utils';
import { Flash, PageTitle } from '@/components/admin/form';
import { SubmitButton } from '@/components/admin/ui';
import { saveStock } from './actions';

export const dynamic = 'force-dynamic';

export default async function StockPage({ searchParams }: { searchParams: Promise<{ ok?: string; low?: string }> }) {
  const { ok, low } = await searchParams;
  const rows = await db.query.products.findMany({
    with: { variants: { orderBy: [asc(productVariants.sortOrder)] } },
    orderBy: [desc(products.isActive), desc(products.createdAt)],
  });
  const list = rows
    .map((p) => ({ ...p, variants: low ? p.variants.filter((v) => v.stock <= 1) : p.variants }))
    .filter((p) => p.variants.length > 0);

  return (
    <div>
      <PageTitle>Stock</PageTitle>
      <Flash ok={ok} />
      <div className="mb-4 flex gap-1">
        <Link href="/admin/stock" className={cn('rounded-sm border px-3 py-1.5 text-[13px]', !low ? 'bg-foreground text-background' : 'bg-card')}>All</Link>
        <Link href="/admin/stock?low=1" className={cn('rounded-sm border px-3 py-1.5 text-[13px]', low ? 'bg-foreground text-background' : 'bg-card')}>Low / sold out</Link>
      </div>

      <form action={saveStock} className="space-y-3">
        {low && <input type="hidden" name="q" value="&low=1" />}
        {list.map((p) => (
          <section key={p.id} className="rounded-sm border bg-card p-3">
            <div className="mb-2 flex items-center gap-3">
              <div className="h-12 w-9 shrink-0 overflow-hidden rounded-sm bg-secondary">
                {p.images[0] && <img src={cld(p.images[0], 80)} alt="" className="h-full w-full object-cover" />}
              </div>
              <Link href={`/admin/products/${p.id}`} className="min-w-0 flex-1 truncate text-sm font-medium">
                {p.name} {!p.isActive && <span className="ml-1 text-xs font-normal text-muted-foreground">(hidden)</span>}
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {p.variants.map((v) => (
                <label key={v.id} className="flex items-center justify-between gap-2 rounded-sm bg-secondary/60 px-2 py-1.5 text-sm">
                  <span className="truncate">{variantLabel(v.size, v.color) || 'One size'}</span>
                  <input type="hidden" name={`orig:${v.id}`} value={v.stock} />
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    name={`stock:${v.id}`}
                    defaultValue={v.stock}
                    className={cn(
                      'h-9 w-14 rounded-sm border bg-card text-center',
                      v.stock === 0 && 'border-destructive/50 text-destructive',
                      v.stock === 1 && 'border-amber-400'
                    )}
                  />
                </label>
              ))}
            </div>
          </section>
        ))}
        {list.length === 0 ? (
          <p className="rounded-sm border bg-card p-8 text-center text-sm text-muted-foreground">Nothing to show.</p>
        ) : (
          <div className="sticky bottom-0 -mx-3 border-t bg-background/95 px-3 py-3 backdrop-blur sm:mx-0">
            <SubmitButton className="w-full">Save stock</SubmitButton>
          </div>
        )}
      </form>
    </div>
  );
}
