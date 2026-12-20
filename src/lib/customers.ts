/**
 * Customers are not a table of their own: every order stores the customer's
 * name, phone and address, and phones are normalised to 98XXXXXXXX when the
 * order is placed. So a customer is "all orders with the same phone".
 * Server-only (imports the database).
 */
import { and, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';

const num = (x: SQL) => sql<number>`coalesce(${x}, 0)`.mapWith(Number);

/** Aggregated `timestamp` values come back as text in UTC without a zone. */
const utc = (v: unknown) => (v instanceof Date ? v : new Date(`${String(v).replace(' ', 'T')}Z`));

/** Value actually kept by the customer: delivered/returned orders, minus returned pieces. */
const keptValue = sql`
  case when ${orders.status} in ('delivered','returned')
    then ${orders.total} - coalesce((
      select sum(oi.unit_price * oi.returned_qty) from order_items oi where oi.order_id = ${orders.id}
    ), 0)
    else 0 end`;

export const VIP_SPEND = 1_000_000; // paisa = Rs 10,000
export const VIP_ORDERS = 3;

export type Segment = 'all' | 'new' | 'returning' | 'vip' | 'open';

export const SEGMENTS: { key: Segment; label: string; hint: string }[] = [
  { key: 'all', label: 'All', hint: '' },
  { key: 'vip', label: 'VIP', hint: `${VIP_ORDERS}+ delivered orders or Rs 10,000+ kept` },
  { key: 'returning', label: 'Returning', hint: '2 or more orders' },
  { key: 'new', label: 'New', hint: '1 order so far' },
  { key: 'open', label: 'Waiting', hint: 'Has an order to confirm or deliver' },
];

export type Sort = 'recent' | 'spent' | 'orders';

const fields = {
  phone: orders.phone,
  name: sql<string>`(array_agg(${orders.customerName} order by ${orders.createdAt} desc))[1]`,
  area: sql<string>`(array_agg(${orders.zoneName} order by ${orders.createdAt} desc))[1]`,
  address: sql<string>`(array_agg(${orders.address} order by ${orders.createdAt} desc))[1]`,
  orders: num(sql`count(*) filter (where ${orders.status} <> 'cancelled')`),
  delivered: num(sql`count(*) filter (where ${orders.status} in ('delivered','returned'))`),
  open: num(sql`count(*) filter (where ${orders.status} in ('pending','confirmed'))`),
  cancelled: num(sql`count(*) filter (where ${orders.status} = 'cancelled')`),
  spent: num(sql`sum(${keptValue})`),
  firstAt: sql<Date>`min(${orders.createdAt})`.mapWith(utc),
  lastAt: sql<Date>`max(${orders.createdAt})`.mapWith(utc),
  tryAtHome: num(sql`count(*) filter (where ${orders.tryAtHome})`),
};

export type CustomerRow = {
  phone: string;
  name: string;
  area: string;
  address: string;
  orders: number;
  delivered: number;
  open: number;
  cancelled: number;
  spent: number;
  firstAt: Date;
  lastAt: Date;
  tryAtHome: number;
};

export function isVip(c: Pick<CustomerRow, 'delivered' | 'spent'>) {
  return c.delivered >= VIP_ORDERS || c.spent >= VIP_SPEND;
}

export function segmentOf(c: CustomerRow): Exclude<Segment, 'all' | 'open'> {
  if (isVip(c)) return 'vip';
  return c.orders >= 2 ? 'returning' : 'new';
}

const SEGMENT_HAVING: Record<Segment, SQL | undefined> = {
  all: undefined,
  vip: sql`count(*) filter (where ${orders.status} in ('delivered','returned')) >= ${VIP_ORDERS} or sum(${keptValue}) >= ${VIP_SPEND}`,
  returning: sql`count(*) filter (where ${orders.status} <> 'cancelled') >= 2`,
  new: sql`count(*) filter (where ${orders.status} <> 'cancelled') <= 1`,
  open: sql`count(*) filter (where ${orders.status} in ('pending','confirmed')) > 0`,
};

const SORT: Record<Sort, SQL> = {
  recent: sql`max(${orders.createdAt}) desc`,
  spent: sql`sum(${keptValue}) desc, max(${orders.createdAt}) desc`,
  orders: sql`count(*) filter (where ${orders.status} <> 'cancelled') desc, max(${orders.createdAt}) desc`,
};

export async function listCustomers(opts: { q?: string; segment?: Segment; sort?: Sort; limit?: number }) {
  const q = opts.q?.trim();
  const digits = q?.replace(/\D/g, '').replace(/^977/, '');
  const where = q
    ? or(ilike(orders.customerName, `%${q}%`), digits ? ilike(orders.phone, `%${digits}%`) : undefined)
    : undefined;
  const having = SEGMENT_HAVING[opts.segment ?? 'all'];

  let query = db.select(fields).from(orders).where(where).groupBy(orders.phone).$dynamic();
  if (having) query = query.having(having);
  const rows = await query.orderBy(SORT[opts.sort ?? 'recent']).limit(opts.limit ?? 200);
  return rows as CustomerRow[];
}

export async function customerSummary() {
  const per = db
    .select({
      phone: orders.phone,
      n: sql<number>`count(*) filter (where ${orders.status} <> 'cancelled')`.as('n'),
      d: sql<number>`count(*) filter (where ${orders.status} in ('delivered','returned'))`.as('d'),
      spent: sql<number>`sum(${keptValue})`.as('spent'),
      first: sql<Date>`min(${orders.createdAt})`.as('first'),
    })
    .from(orders)
    .groupBy(orders.phone)
    .as('per');
  const monthAgo = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [row] = await db
    .select({
      total: num(sql`count(*)`),
      returning: num(sql`count(*) filter (where ${per.n} >= 2)`),
      vip: num(sql`count(*) filter (where ${per.d} >= ${VIP_ORDERS} or ${per.spent} >= ${VIP_SPEND})`),
      newThisMonth: num(sql`count(*) filter (where ${per.first} >= ${monthAgo}::timestamptz at time zone 'UTC')`),
      spent: num(sql`sum(${per.spent})`),
    })
    .from(per);
  return row;
}

export async function getCustomer(phone: string) {
  const [summary] = (await db.select(fields).from(orders).where(eq(orders.phone, phone)).groupBy(orders.phone)) as CustomerRow[];
  if (!summary) return null;
  const history = await db.query.orders.findMany({
    where: and(eq(orders.phone, phone)),
    with: { items: true },
    orderBy: [desc(orders.createdAt)],
  });
  const addresses = [...new Map(history.map((o) => [`${o.zoneName}|${o.address}`, { area: o.zoneName, address: o.address }])).values()];
  return { summary, history, addresses };
}
