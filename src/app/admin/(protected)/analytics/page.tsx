import Link from 'next/link';
import { and, count, desc, eq, gte, inArray, ne, sql, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { events, orderItems, orders } from '@/lib/db/schema';
import { CHANNEL_LABEL, PAYMENT_LABEL, SOURCE_LABEL } from '@/lib/orders';
import { cn, formatPrice } from '@/lib/utils';
import { Card, PageTitle } from '@/components/admin/form';

export const dynamic = 'force-dynamic';

const RANGES = [
  { d: '7', label: '7 days' },
  { d: '30', label: '30 days' },
  { d: '90', label: '90 days' },
  { d: 'all', label: 'All time' },
];

function sinceFor(days: string): Date | null {
  return days === 'all' ? null : new Date(Date.now() - Number(days) * 86_400_000);
}

const num = (x: SQL) => sql<number>`coalesce(${x}, 0)`.mapWith(Number);
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d = '30' } = await searchParams;
  const range = RANGES.find((r) => r.d === d) ?? RANGES[1];
  const since = sinceFor(range.d);

  const inRange = since ? gte(orders.createdAt, since) : undefined;
  const live = and(inRange, ne(orders.status, 'cancelled'));
  const fulfilled = sql`${orders.status} in ('delivered','returned')`;
  const isFulfilled = and(inRange, inArray(orders.status, ['delivered', 'returned']));

  const [kpi, items, bySource, byChannel, byZone, byPay, tryAtHome, perProduct, taps] = await Promise.all([
    db
      .select({
        all: count(),
        cancelled: num(sql`count(*) filter (where ${orders.status} = 'cancelled')`),
        open: num(sql`count(*) filter (where ${orders.status} in ('pending','confirmed'))`),
        fulfilled: num(sql`count(*) filter (where ${fulfilled})`),
        returned: num(sql`count(*) filter (where ${orders.status} = 'returned')`),
      })
      .from(orders)
      .where(inRange),
    db
      .select({
        qty: num(sql`sum(${orderItems.quantity})`),
        returned: num(sql`sum(${orderItems.returnedQty})`),
        kept: num(sql`sum(${orderItems.unitPrice} * (${orderItems.quantity} - ${orderItems.returnedQty}))`),
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(isFulfilled),
    db.select({ k: orders.source, n: count() }).from(orders).where(live).groupBy(orders.source).orderBy(desc(count())),
    db.select({ k: orders.channel, n: count() }).from(orders).where(live).groupBy(orders.channel).orderBy(desc(count())),
    db.select({ k: orders.zoneName, n: count() }).from(orders).where(live).groupBy(orders.zoneName).orderBy(desc(count())),
    db.select({ k: orders.paymentMethod, n: count() }).from(orders).where(live).groupBy(orders.paymentMethod).orderBy(desc(count())),
    db
      .select({
        k: orders.tryAtHome,
        orders: num(sql`count(distinct ${orders.id})`),
        qty: num(sql`sum(${orderItems.quantity})`),
        returned: num(sql`sum(${orderItems.returnedQty})`),
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(isFulfilled)
      .groupBy(orders.tryAtHome),
    db
      .select({
        productId: orderItems.productId,
        name: sql<string>`max(${orderItems.productName})`,
        orders: num(sql`count(distinct ${orderItems.orderId})`),
        ordered: num(sql`sum(${orderItems.quantity})`),
        delivered: num(sql`sum(${orderItems.quantity}) filter (where ${fulfilled})`),
        returned: num(sql`sum(${orderItems.returnedQty}) filter (where ${fulfilled})`),
        revenue: num(sql`sum(${orderItems.unitPrice} * (${orderItems.quantity} - ${orderItems.returnedQty})) filter (where ${fulfilled})`),
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(live)
      .groupBy(orderItems.productId)
      .orderBy(desc(sql`sum(${orderItems.quantity})`)),
    db
      .select({ type: events.type, productId: events.productId, n: count() })
      .from(events)
      .where(and(inArray(events.type, ['whatsapp_click', 'viber_click']), since ? gte(events.createdAt, since) : undefined))
      .groupBy(events.type, events.productId),
  ]);

  const k = kpi[0];
  const it = items[0];
  const liveOrders = k.all - k.cancelled;
  const tapsFor = (pid: string | null) => taps.filter((t) => t.productId === pid).reduce((s, t) => s + t.n, 0);
  const waTaps = taps.filter((t) => t.type === 'whatsapp_click').reduce((s, t) => s + t.n, 0);
  const viberTaps = taps.filter((t) => t.type === 'viber_click').reduce((s, t) => s + t.n, 0);
  const tryRow = tryAtHome.find((r) => r.k === true);
  const normalRow = tryAtHome.find((r) => r.k === false);

  return (
    <div className="space-y-4">
      <PageTitle>Sales report</PageTitle>

      <div className="flex gap-1">
        {RANGES.map((r) => (
          <Link
            key={r.d}
            href={`/admin/analytics?d=${r.d}`}
            className={cn('rounded-sm border px-3 py-1.5 text-[13px]', r.d === range.d ? 'border-foreground bg-foreground text-background' : 'bg-card')}
          >
            {r.label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="Orders" value={liveOrders} sub={`${k.open} open · ${k.cancelled} cancelled`} />
        <Stat label="Sales kept" value={formatPrice(it.kept)} sub={`from ${k.fulfilled} delivered orders`} />
        <Stat
          label="Return rate (items)"
          value={`${pct(it.returned, it.qty)}%`}
          sub={`${it.returned} of ${it.qty} pieces came back`}
        />
        <Stat
          label="Fully returned orders"
          value={`${pct(k.returned, k.fulfilled)}%`}
          sub={`${k.returned} of ${k.fulfilled} orders`}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Where customers found us">
          <Bars
            rows={bySource.map((r) => ({ label: r.k ? SOURCE_LABEL[r.k] : 'Not told', n: r.n }))}
            empty="No orders yet"
          />
          <p className="mt-3 text-xs text-muted-foreground">
            Auto-detected from Facebook / TikTok / Instagram links, or chosen by the customer at checkout. Add{' '}
            <code>?src=fb</code>, <code>?src=tt</code> or <code>?src=ig</code> to links you post.
          </p>
        </Card>
        <Card title="How orders came in">
          <Bars rows={byChannel.map((r) => ({ label: CHANNEL_LABEL[r.k], n: r.n }))} empty="No orders yet" />
          <p className="mt-3 text-xs text-muted-foreground">
            Order-button taps: {waTaps} WhatsApp · {viberTaps} Viber
          </p>
        </Card>
      </div>

      <Card title="Products">
        {perProduct.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sales in this period.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pl-4 pr-2 font-medium sm:pl-0">Product</th>
                  <th className="px-2 py-2 text-right font-medium">Orders</th>
                  <th className="px-2 py-2 text-right font-medium">Pieces</th>
                  <th className="px-2 py-2 text-right font-medium">Returned</th>
                  <th className="px-2 py-2 font-medium">Return rate</th>
                  <th className="px-2 py-2 text-right font-medium">Kept sales</th>
                  <th className="py-2 pl-2 pr-4 text-right font-medium sm:pr-0" title="WhatsApp + Viber button taps">Chat taps</th>
                </tr>
              </thead>
              <tbody>
                {perProduct.map((p) => {
                  const rate = pct(p.returned, p.delivered);
                  return (
                    <tr key={p.productId ?? p.name} className="border-b last:border-0">
                      <td className="py-2 pl-4 pr-2 sm:pl-0">
                        {p.productId ? (
                          <Link href={`/admin/products/${p.productId}`} className="hover:underline">{p.name}</Link>
                        ) : (
                          <span className="text-muted-foreground">{p.name} (deleted)</span>
                        )}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">{p.orders}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{p.ordered}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{p.returned}</td>
                      <td className="px-2 py-2">
                        <span className="flex items-center gap-2" title={`${p.returned} of ${p.delivered} delivered pieces returned`}>
                          <span className="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
                            <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${rate}%` }} />
                          </span>
                          <span className="tabular-nums">{p.delivered ? `${rate}%` : '—'}</span>
                        </span>
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">{formatPrice(p.revenue)}</td>
                      <td className="py-2 pl-2 pr-4 text-right tabular-nums sm:pr-0">{tapsFor(p.productId)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Try at home">
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Try-at-home orders</dt>
              <dd className="text-xl font-medium tabular-nums">
                {tryRow?.orders ?? 0}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  · {pct(tryRow?.returned ?? 0, tryRow?.qty ?? 0)}% of pieces returned
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Regular orders</dt>
              <dd className="text-xl font-medium tabular-nums">
                {normalRow?.orders ?? 0}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  · {pct(normalRow?.returned ?? 0, normalRow?.qty ?? 0)}% returned
                </span>
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">Delivered orders only.</p>
        </Card>
        <Card title="Delivery areas">
          <Bars rows={byZone.map((r) => ({ label: r.k, n: r.n }))} empty="No orders yet" />
        </Card>
        <Card title="Payment">
          <Bars rows={byPay.map((r) => ({ label: PAYMENT_LABEL[r.k], n: r.n }))} empty="No orders yet" />
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub: string }) {
  return (
    <div className="rounded-sm border bg-card p-3 sm:p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-serif text-3xl leading-none tabular-nums">{value}</p>
      <p className="mt-1.5 text-[11px] text-muted-foreground">{sub}</p>
    </div>
  );
}

/** Single-series horizontal bar list: one ink colour, values printed as text. */
function Bars({ rows, empty }: { rows: { label: string; n: number }[]; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  const total = rows.reduce((s, r) => s + r.n, 0);
  const max = Math.max(...rows.map((r) => r.n));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${r.n} orders (${pct(r.n, total)}%)`}>
          <div className="flex justify-between text-sm">
            <span>{r.label}</span>
            <span className="tabular-nums text-muted-foreground">
              {r.n} <span className="text-xs">· {pct(r.n, total)}%</span>
            </span>
          </div>
          <div className="mt-1 h-2 rounded-r bg-muted">
            <div className="h-full rounded-r bg-foreground/75" style={{ width: `${Math.max(2, (r.n / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
