import Link from 'next/link';
import { Crown, Phone, Search } from 'lucide-react';
import { SEGMENTS, customerSummary, listCustomers, segmentOf, type Segment, type Sort } from '@/lib/customers';
import { telLink, whatsappLink } from '@/lib/settings';
import { cn, formatPrice, timeAgo } from '@/lib/utils';
import { PageTitle, inputCls } from '@/components/admin/form';
import { WhatsAppIcon } from '@/components/shop/chat-icons';

export const dynamic = 'force-dynamic';

const SORTS: { key: Sort; label: string }[] = [
  { key: 'recent', label: 'Latest order' },
  { key: 'spent', label: 'Most spent' },
  { key: 'orders', label: 'Most orders' },
];

const SEG_STYLE = {
  vip: 'bg-amber-100 text-amber-900',
  returning: 'bg-emerald-100 text-emerald-900',
  new: 'bg-sky-100 text-sky-900',
} as const;
const SEG_LABEL = { vip: 'VIP', returning: 'Returning', new: 'New' } as const;

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; seg?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q ?? '';
  const seg = (SEGMENTS.find((x) => x.key === sp.seg)?.key ?? 'all') as Segment;
  const sort = (SORTS.find((x) => x.key === sp.sort)?.key ?? 'recent') as Sort;

  const [rows, sum] = await Promise.all([listCustomers({ q, segment: seg, sort }), customerSummary()]);
  const href = (p: Partial<{ seg: string; sort: string }>) => {
    const u = new URLSearchParams();
    if (q) u.set('q', q);
    const s2 = p.seg ?? seg;
    const o2 = p.sort ?? sort;
    if (s2 !== 'all') u.set('seg', s2);
    if (o2 !== 'recent') u.set('sort', o2);
    const qs = u.toString();
    return `/admin/customers${qs ? `?${qs}` : ''}`;
  };

  return (
    <div>
      <PageTitle>Customers</PageTitle>

      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="Customers" value={String(sum.total)} sub={`${sum.newThisMonth} new in 30 days`} />
        <Stat label="Came back" value={String(sum.returning)} sub={sum.total ? `${Math.round((sum.returning / sum.total) * 100)}% ordered again` : '—'} />
        <Stat label="VIP" value={String(sum.vip)} sub="best customers" />
        <Stat label="Avg. per customer" value={sum.total ? formatPrice(Math.round(sum.spent / sum.total)) : '—'} sub="kept, after returns" />
      </div>

      <form className="relative mb-3" action="/admin/customers">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input name="q" defaultValue={q} placeholder="Search name or phone" className={cn(inputCls, 'rounded-full pl-9')} />
        {seg !== 'all' && <input type="hidden" name="seg" value={seg} />}
      </form>

      <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
        {SEGMENTS.map((x) => (
          <Link
            key={x.key}
            href={href({ seg: x.key })}
            title={x.hint}
            className={cn(
              'shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] transition-colors',
              seg === x.key ? 'border-foreground bg-foreground text-background' : 'bg-card hover:border-foreground/50'
            )}
          >
            {x.label}
          </Link>
        ))}
      </div>
      <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        Sort:
        {SORTS.map((x) => (
          <Link key={x.key} href={href({ sort: x.key })} className={sort === x.key ? 'font-semibold text-foreground underline underline-offset-4' : ''}>
            {x.label}
          </Link>
        ))}
      </p>

      {rows.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
          {q || seg !== 'all' ? 'No customers match.' : 'No customers yet. They appear here after their first order.'}
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((c) => {
            const sg = segmentOf(c);
            return (
              <li key={c.phone} className="rounded-xl border bg-card transition-colors hover:border-foreground/40">
                <div className="flex items-center gap-3 p-3">
                  <Link href={`/admin/customers/${c.phone}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary font-serif text-lg">
                      {(c.name || '?').trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-medium">{c.name}</span>
                        <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide', SEG_STYLE[sg])}>
                          {sg === 'vip' && <Crown className="h-3 w-3" />}
                          {SEG_LABEL[sg]}
                        </span>
                        {c.open > 0 && <span className="shrink-0 rounded-full bg-foreground px-2 py-0.5 text-[10px] text-background">{c.open} open</span>}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {c.phone} · {c.area} · last order {timeAgo(c.lastAt)}
                      </span>
                      <span className="block text-xs">
                        <span className="font-medium tabular-nums">{c.orders}</span> order{c.orders === 1 ? '' : 's'} ·{' '}
                        <span className="font-medium tabular-nums">{formatPrice(c.spent)}</span> kept
                      </span>
                    </span>
                  </Link>
                  <a href={telLink(c.phone)} aria-label={`Call ${c.name}`} className="btn btn-outline h-9 w-9 shrink-0">
                    <Phone className="h-4 w-4" />
                  </a>
                  <a href={whatsappLink(`977${c.phone}`)} target="_blank" rel="noopener" aria-label={`WhatsApp ${c.name}`} className="btn btn-whatsapp h-9 w-9 shrink-0">
                    <WhatsAppIcon className="h-4 w-4" />
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {rows.length >= 200 && <p className="mt-3 text-center text-xs text-muted-foreground">Showing the first 200. Search to find others.</p>}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border bg-card p-3 sm:p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-serif text-2xl leading-none tabular-nums sm:text-3xl">{value}</p>
      <p className="mt-1.5 text-[11px] text-muted-foreground">{sub}</p>
    </div>
  );
}
