import Link from 'next/link';
import { and, count, desc, eq, ilike, or, type SQL } from 'drizzle-orm';
import { Plus, Shirt } from 'lucide-react';
import { db } from '@/lib/db';
import { orders, type OrderStatus } from '@/lib/db/schema';
import { CHANNEL_LABEL } from '@/lib/orders';
import { cn, formatPrice, timeAgo } from '@/lib/utils';
import { StatusBadge } from '@/components/admin/status-badge';
import { PageTitle, inputCls } from '@/components/admin/form';

export const dynamic = 'force-dynamic';

const TABS: { key: OrderStatus | 'all'; label: string }[] = [
  { key: 'pending', label: 'New' },
  { key: 'confirmed', label: 'To deliver' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'returned', label: 'Returned' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'all', label: 'All' },
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ s?: string; q?: string }> }) {
  const { s = 'pending', q = '' } = await searchParams;
  const tab = TABS.find((t) => t.key === s)?.key ?? 'pending';

  const where: SQL[] = [];
  if (q.trim()) {
    const like = `%${q.trim()}%`;
    where.push(or(ilike(orders.customerName, like), ilike(orders.phone, like), ilike(orders.orderNumber, like))!);
  } else if (tab !== 'all') {
    where.push(eq(orders.status, tab));
  }

  const [rows, counts] = await Promise.all([
    db.query.orders.findMany({
      where: where.length ? and(...where) : undefined,
      with: { items: true },
      orderBy: [desc(orders.createdAt)],
      limit: 100,
    }),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
  ]);
  const countOf = (k: string) => counts.find((c) => c.status === k)?.n ?? 0;

  return (
    <div>
      <PageTitle
        action={
          <Link href="/admin/orders/new" className="inline-flex h-9 items-center gap-1.5 bg-foreground px-3 text-sm text-background">
            <Plus className="h-4 w-4" /> Add order
          </Link>
        }
      >
        Orders
      </PageTitle>

      <form className="mb-3">
        <input name="q" defaultValue={q} placeholder="Search name, phone or order no." className={inputCls} />
      </form>

      {!q && (
        <div className="no-scrollbar -mx-3 mb-4 flex gap-1 overflow-x-auto px-3">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/admin/orders?s=${t.key}`}
              className={cn(
                'shrink-0 rounded-sm border px-3 py-1.5 text-[13px]',
                tab === t.key ? 'border-foreground bg-foreground text-background' : 'bg-card'
              )}
            >
              {t.label}
              {t.key !== 'all' && <span className="ml-1.5 opacity-60">{countOf(t.key)}</span>}
            </Link>
          ))}
        </div>
      )}

      {rows.length === 0 ? (
        <p className="rounded-sm border bg-card p-8 text-center text-sm text-muted-foreground">No orders here.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="block rounded-sm border bg-card p-3 hover:border-foreground/40">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">{o.customerName}</p>
                    <p className="text-xs text-muted-foreground">
                      {o.phone} · {o.zoneName}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatPrice(o.total)}</p>
                    <p className="text-xs text-muted-foreground">{timeAgo(o.createdAt)}</p>
                  </div>
                </div>
                <p className="mt-1.5 truncate text-xs text-muted-foreground">
                  {o.items.map((i) => `${i.productName}${i.size ? ` (${i.size})` : ''}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(', ')}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={o.status} />
                  {o.tryAtHome && (
                    <span className="inline-flex items-center gap-1 rounded-sm bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-900">
                      <Shirt className="h-3 w-3" /> Try at home
                    </span>
                  )}
                  {o.channel !== 'website' && (
                    <span className="rounded-sm bg-muted px-2 py-0.5 text-[11px]">{CHANNEL_LABEL[o.channel]}</span>
                  )}
                  {o.isPaid && <span className="rounded-sm bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-900">Paid</span>}
                  <span className="ml-auto text-[11px] text-muted-foreground">{o.orderNumber}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
