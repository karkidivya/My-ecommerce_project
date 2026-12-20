import Link from 'next/link';
import { and, asc, count, desc, eq, gte, like, lte, sql } from 'drizzle-orm';
import { AlertTriangle, ArrowRight, Plus } from 'lucide-react';
import { db } from '@/lib/db';
import { orders, products, productVariants } from '@/lib/db/schema';
import { DEFAULT_SETTINGS, getSettings } from '@/lib/settings';
import { formatPrice, timeAgo, variantLabel } from '@/lib/utils';
import { DEMO_SLUG_PREFIX } from '@/lib/demo-catalog';
import { StatusBadge } from '@/components/admin/status-badge';
import { Card } from '@/components/admin/form';

export const dynamic = 'force-dynamic';

function startOfTodayNepal() {
  // Nepal is UTC+5:45 — "today" should mean the shop's day, not the server's.
  const offset = 345 * 60_000;
  const local = new Date(Date.now() + offset);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - offset);
}

export default async function Dashboard() {
  const today = startOfTodayNepal();
  const [s, counts, todayRow, recent, low, demoRow] = await Promise.all([
    getSettings(),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
    db
      .select({ n: count(), total: sql<number>`coalesce(sum(${orders.total}),0)`.mapWith(Number) })
      .from(orders)
      .where(and(gte(orders.createdAt, today), sql`${orders.status} <> 'cancelled'`)),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(5),
    db
      .select({ id: productVariants.id, productId: products.id, name: products.name, size: productVariants.size, color: productVariants.color, stock: productVariants.stock })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(eq(products.isActive, true), lte(productVariants.stock, 1)))
      .orderBy(asc(productVariants.stock), asc(products.name))
      .limit(8),
    db.select({ n: count() }).from(products).where(like(products.slug, `${DEMO_SLUG_PREFIX}%`)),
  ]);
  const c = (k: string) => counts.find((x) => x.status === k)?.n ?? 0;
  const needsSetup = s.phone === DEFAULT_SETTINGS.phone || s.whatsapp === DEFAULT_SETTINGS.whatsapp;
  const demoCount = demoRow[0].n;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl">Namaste 👋</h1>
        <Link href="/admin/products/new" className="inline-flex h-9 items-center gap-1.5 bg-foreground px-3 text-sm text-background">
          <Plus className="h-4 w-4" /> Product
        </Link>
      </div>

      {needsSetup && (
        <Link href="/admin/settings" className="flex items-center gap-2 rounded-sm border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Set your real phone, WhatsApp and Viber numbers in Settings before sharing the shop link.
        </Link>
      )}

      {demoCount > 0 && (
        <p className="flex items-start gap-2 rounded-sm border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {demoCount} demo product{demoCount === 1 ? '' : 's'} with stock photos {demoCount === 1 ? 'is' : 'are'} live.
            Remove them before sharing the shop link: <code className="font-mono">npm run db:demo:remove</code>
          </span>
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Tile href="/admin/orders?s=pending" label="New orders" value={c('pending')} sub="call to confirm" strong={c('pending') > 0} />
        <Tile href="/admin/orders?s=confirmed" label="To deliver" value={c('confirmed')} sub="confirmed" />
        <Tile href="/admin/orders?s=all" label="Today" value={todayRow[0].n} sub={formatPrice(todayRow[0].total)} />
        <Tile href="/admin/stock?low=1" label="Low stock" value={low.length} sub="1 or 0 left" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Latest orders">
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders yet. Share your shop link on Facebook, TikTok and Instagram!</p>
          ) : (
            <ul className="divide-y">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{o.customerName}</span>
                      <span className="text-xs text-muted-foreground">{timeAgo(o.createdAt)} · {formatPrice(o.total)}</span>
                    </span>
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/orders?s=all" className="mt-2 inline-flex items-center gap-1 text-xs">
            All orders <ArrowRight className="h-3 w-3" />
          </Link>
        </Card>

        <Card title="Running low">
          {low.length === 0 ? (
            <p className="text-sm text-muted-foreground">All good — nothing below 2 pieces.</p>
          ) : (
            <ul className="divide-y">
              {low.map((v) => (
                <li key={v.id} className="flex justify-between py-2 text-sm">
                  <Link href={`/admin/products/${v.productId}`} className="truncate">
                    {v.name} <span className="text-muted-foreground">{variantLabel(v.size, v.color)}</span>
                  </Link>
                  <span className={v.stock === 0 ? 'font-medium text-destructive' : 'font-medium text-amber-700'}>
                    {v.stock === 0 ? 'Sold out' : '1 left'}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/stock" className="mt-2 inline-flex items-center gap-1 text-xs">
            Update stock <ArrowRight className="h-3 w-3" />
          </Link>
        </Card>
      </div>
    </div>
  );
}

function Tile({ href, label, value, sub, strong }: { href: string; label: string; value: number; sub: string; strong?: boolean }) {
  return (
    <Link href={href} className={`rounded-sm border p-3 sm:p-4 ${strong ? 'border-foreground bg-foreground text-background' : 'bg-card'}`}>
      <p className={`text-xs ${strong ? 'text-background/70' : 'text-muted-foreground'}`}>{label}</p>
      <p className="mt-1 font-serif text-3xl leading-none tabular-nums">{value}</p>
      <p className={`mt-1.5 text-[11px] ${strong ? 'text-background/70' : 'text-muted-foreground'}`}>{sub}</p>
    </Link>
  );
}
