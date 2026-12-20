import Link from 'next/link';
import { and, asc, count, desc, eq, gte, like, lt, lte, ne, sql } from 'drizzle-orm';
import { AlertTriangle, ArrowRight, Plus, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { db } from '@/lib/db';
import { orderItems, orders, products, productVariants } from '@/lib/db/schema';
import { getSettings } from '@/lib/settings';
import { customerSummary } from '@/lib/customers';
import { cn, formatPrice, timeAgo, variantLabel } from '@/lib/utils';
import { DEMO_SLUG_PREFIX } from '@/lib/demo-catalog';
import { cld } from '@/lib/image';
import { StatusBadge } from '@/components/admin/status-badge';
import { Card } from '@/components/admin/form';

export const dynamic = 'force-dynamic';

// Nepal is UTC+5:45: "today" and "this month" mean the shop's calendar, not the server's.
const NPT = 345 * 60_000;
const DAYS = 14;
const DUMMY = /^(977)?9800000000$/;

function nepalMidnight(daysAgo = 0) {
  const local = new Date(Date.now() + NPT);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - NPT - daysAgo * 86_400_000);
}

function nepalMonthStart(monthsAgo = 0) {
  const local = new Date(Date.now() + NPT);
  const d = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - monthsAgo, 1));
  return new Date(d.getTime() - NPT);
}

const money = sql<number>`coalesce(sum(${orders.total}), 0)`.mapWith(Number);
const notCancelled = ne(orders.status, 'cancelled');

/** The date ranges the dashboard compares, computed once per request. */
function periods() {
  const monthStart = nepalMonthStart();
  const lastMonthStart = nepalMonthStart(1);
  return {
    today: nepalMidnight(),
    chartStart: nepalMidnight(DAYS - 1),
    monthStart,
    lastMonthStart,
    // Same number of days into last month, so the comparison is fair.
    lastMonthSameDay: new Date(lastMonthStart.getTime() + (Date.now() - monthStart.getTime())),
    monthName: new Date(Date.now() + NPT).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }),
  };
}

export default async function Dashboard() {
  const { today, chartStart, monthStart, lastMonthStart, lastMonthSameDay, monthName } = periods();

  const [s, counts, todayRow, month, lastMonth, daily, top, recent, low, demoRow, cust] = await Promise.all([
    getSettings(),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
    db.select({ n: count(), total: money }).from(orders).where(and(gte(orders.createdAt, today), notCancelled)),
    db.select({ n: count(), total: money }).from(orders).where(and(gte(orders.createdAt, monthStart), notCancelled)),
    db
      .select({ n: count(), total: money })
      .from(orders)
      .where(and(gte(orders.createdAt, lastMonthStart), lt(orders.createdAt, lastMonthSameDay), notCancelled)),
    db
      .select({
        day: sql<string>`to_char(${orders.createdAt} + interval '5 hours 45 minutes', 'YYYY-MM-DD')`,
        n: count(),
        total: money,
      })
      .from(orders)
      .where(and(gte(orders.createdAt, chartStart), notCancelled))
      .groupBy(sql`1`),
    db
      .select({
        productId: orderItems.productId,
        name: sql<string>`max(${orderItems.productName})`,
        image: sql<string | null>`max(${orderItems.image})`,
        qty: sql<number>`sum(${orderItems.quantity})`.mapWith(Number),
        value: sql<number>`sum(${orderItems.quantity} * ${orderItems.unitPrice})`.mapWith(Number),
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(gte(orders.createdAt, monthStart), notCancelled))
      .groupBy(orderItems.productId)
      .orderBy(desc(sql`4`))
      .limit(5),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(5),
    db
      .select({ id: productVariants.id, productId: products.id, name: products.name, size: productVariants.size, color: productVariants.color, stock: productVariants.stock })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(eq(products.isActive, true), lte(productVariants.stock, 1)))
      .orderBy(asc(productVariants.stock), asc(products.name))
      .limit(8),
    db.select({ n: count() }).from(products).where(like(products.slug, `${DEMO_SLUG_PREFIX}%`)),
    customerSummary(),
  ]);

  const c = (k: string) => counts.find((x) => x.status === k)?.n ?? 0;
  const dummy = [s.phone, s.whatsapp, s.viber].filter((n) => DUMMY.test(n.replace(/\D/g, '')));
  const demoCount = demoRow[0].n;

  const m = month[0];
  const lm = lastMonth[0];
  const change = lm.total > 0 ? Math.round(((m.total - lm.total) / lm.total) * 100) : null;
  const avg = m.n > 0 ? Math.round(m.total / m.n) : 0;

  const byDay = new Map(daily.map((d) => [d.day, d]));
  const bars = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(chartStart.getTime() + NPT + i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const row = byDay.get(key);
    return {
      key,
      label: d.toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'UTC' }),
      weekday: d.toLocaleDateString('en-GB', { weekday: 'narrow', timeZone: 'UTC' }),
      total: row?.total ?? 0,
      n: row?.n ?? 0,
    };
  });
  const peak = Math.max(...bars.map((b) => b.total), 1);
  const twoWeeks = bars.reduce((a, b) => a + b.total, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl">Namaste 👋</h1>
        <Link href="/admin/products/new" className="btn btn-dark h-10 px-4 text-sm">
          <Plus className="h-4 w-4" /> Product
        </Link>
      </div>

      {dummy.length > 0 && (
        <Link href="/admin/settings" className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {dummy.length === 1 && s.viber === dummy[0]
            ? 'The Viber number is still the placeholder 9800000000. Set your real Viber number in Settings.'
            : 'Set your real phone, WhatsApp and Viber numbers in Settings before sharing the shop link.'}
        </Link>
      )}

      {demoCount > 0 && (
        <p className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">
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

      {/* Sales */}
      <section className="overflow-hidden rounded-2xl border bg-card">
        <div className="grid gap-px bg-border sm:grid-cols-3">
          <div className="bg-card p-4 sm:p-5">
            <p className="text-xs text-muted-foreground">Sales in {monthName}</p>
            <p className="mt-1 font-serif text-3xl leading-none tabular-nums">{formatPrice(m.total)}</p>
            <p className="mt-2 flex items-center gap-1 text-xs">
              {change === null ? (
                <span className="text-muted-foreground">No sales last month to compare</span>
              ) : (
                <>
                  <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium', change >= 0 ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900')}>
                    {change >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {change >= 0 ? '+' : ''}
                    {change}%
                  </span>
                  <span className="text-muted-foreground">vs same days last month</span>
                </>
              )}
            </p>
          </div>
          <div className="bg-card p-4 sm:p-5">
            <p className="text-xs text-muted-foreground">Orders this month</p>
            <p className="mt-1 font-serif text-3xl leading-none tabular-nums">{m.n}</p>
            <p className="mt-2 text-xs text-muted-foreground">Average order {avg ? formatPrice(avg) : '—'}</p>
          </div>
          <Link href="/admin/customers" className="group bg-card p-4 transition-colors hover:bg-secondary/50 sm:p-5">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Users className="h-3.5 w-3.5" /> Customers
            </p>
            <p className="mt-1 font-serif text-3xl leading-none tabular-nums">{cust.total}</p>
            <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
              {cust.returning} came back · {cust.vip} VIP <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </p>
          </Link>
        </div>

        <div className="border-t p-4 sm:p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-muted-foreground">Last {DAYS} days</h2>
            <span className="text-xs text-muted-foreground tabular-nums">{formatPrice(twoWeeks)} total</span>
          </div>
          <div className="flex h-40 items-end gap-1 sm:gap-1.5" role="img" aria-label={`Daily sales for the last ${DAYS} days`}>
            {bars.map((b, i) => (
              <div key={b.key} className="group relative flex h-full flex-1 flex-col justify-end">
                <span className="pointer-events-none absolute -top-1 left-1/2 z-10 hidden -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] text-background group-hover:block">
                  {b.key.slice(5)} · {formatPrice(b.total)} · {b.n} order{b.n === 1 ? '' : 's'}
                </span>
                <div
                  className={cn(
                    'w-full rounded-t-md transition-colors',
                    b.total === 0 ? 'bg-muted' : i === DAYS - 1 ? 'bg-accent' : 'bg-foreground/80 group-hover:bg-foreground'
                  )}
                  style={{ height: `${b.total === 0 ? 3 : Math.max(6, (b.total / peak) * 100)}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex gap-1 text-center text-[10px] text-muted-foreground sm:gap-1.5">
            {bars.map((b, i) => (
              <span key={b.key} className={cn('flex-1 tabular-nums', i === DAYS - 1 && 'font-semibold text-accent')}>
                <span className="block">{b.weekday}</span>
                {b.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 [&>*]:min-w-0">
        <Card title={`Best sellers in ${monthName}`}>
          {top.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sales yet this month.</p>
          ) : (
            <ol className="divide-y">
              {top.map((p, i) => (
                <li key={p.productId ?? p.name} className="flex items-center gap-3 py-2 text-sm">
                  <span className="w-4 text-center font-serif text-lg text-accent">{i + 1}</span>
                  {p.image ? (
                    <img src={cld(p.image, 80)} alt="" loading="lazy" className="h-10 w-8 shrink-0 rounded object-cover" />
                  ) : (
                    <span className="h-10 w-8 shrink-0 rounded bg-secondary" />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    {p.productId ? <Link href={`/admin/products/${p.productId}`}>{p.name}</Link> : p.name}
                  </span>
                  <span className="shrink-0 text-right text-xs tabular-nums">
                    <span className="block font-medium">{p.qty} sold</span>
                    <span className="text-muted-foreground">{formatPrice(p.value)}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
          <Link href="/admin/analytics" className="mt-2 inline-flex items-center gap-1 text-xs">
            Full sales report <ArrowRight className="h-3 w-3" />
          </Link>
        </Card>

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

        <Card title="Running low" className="md:col-span-2">
          {low.length === 0 ? (
            <p className="text-sm text-muted-foreground">All good — nothing below 2 pieces.</p>
          ) : (
            <ul className="divide-y sm:columns-2 sm:gap-8 sm:divide-y-0">
              {low.map((v) => (
                <li key={v.id} className="flex break-inside-avoid justify-between gap-3 py-2 text-sm">
                  <Link href={`/admin/products/${v.productId}`} className="min-w-0 truncate">
                    {v.name} <span className="text-muted-foreground">{variantLabel(v.size, v.color)}</span>
                  </Link>
                  <span className={cn('shrink-0 font-medium', v.stock === 0 ? 'text-destructive' : 'text-amber-700')}>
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
    <Link
      href={href}
      className={cn(
        'rounded-xl border p-3 transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-20px_hsl(24_10%_10%)] sm:p-4',
        strong ? 'border-foreground bg-foreground text-background' : 'bg-card'
      )}
    >
      <p className={`text-xs ${strong ? 'text-background/70' : 'text-muted-foreground'}`}>{label}</p>
      <p className="mt-1 font-serif text-3xl leading-none tabular-nums">{value}</p>
      <p className={`mt-1.5 text-[11px] ${strong ? 'text-background/70' : 'text-muted-foreground'}`}>{sub}</p>
    </Link>
  );
}
