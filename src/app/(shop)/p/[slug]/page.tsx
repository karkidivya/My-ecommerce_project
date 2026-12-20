import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronDown, Truck } from 'lucide-react';
import { getSettings } from '@/lib/settings';
import { getProductBySlug, getZones, listProducts } from '@/lib/catalog';
import { cld } from '@/lib/image';
import { formatPrice } from '@/lib/utils';
import { ProductImage } from '@/components/shop/product-image';
import { ProductBuy } from '@/components/shop/product-buy';
import { ProductGrid } from '@/components/shop/product-card';
import { PolicyList } from '@/components/shop/policy-list';
import { Ne } from '@/components/shop/ne';

export const dynamic = 'force-dynamic';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3008';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return {};
  const desc = `${formatPrice(p.price)} · Same-day delivery in Gaighat · Try at home · Cash on delivery.`;
  return {
    title: p.name,
    description: p.description ? `${p.description.slice(0, 120)} — ${desc}` : desc,
    openGraph: {
      title: `${p.name} — ${formatPrice(p.price)}`,
      description: desc,
      images: p.images[0] ? [cld(p.images[0], 1200, 'h_630,c_fill')] : [],
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, s, zones] = await Promise.all([getProductBySlug(slug), getSettings(), getZones()]);
  if (!p) notFound();

  const related = p.categoryId
    ? await listProducts({ categoryId: p.categoryId, newArrivalDays: s.newArrivalDays, limit: 4, excludeId: p.id })
    : [];
  const activeZones = zones.filter((z) => z.status === 'active');
  const url = `${APP_URL}/p/${p.slug}`;
  const off =
    p.compareAtPrice && p.compareAtPrice > p.price
      ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100)
      : 0;
  const inStock = p.variants.some((v) => v.stock > 0);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    image: p.images.map((i) => cld(i, 800)),
    description: p.description ?? undefined,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'NPR',
      price: (p.price / 100).toFixed(0),
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url,
    },
  };

  return (
    <div className="mx-auto max-w-6xl pb-8 lg:px-6 lg:pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="lg:grid lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        {/* Gallery: swipe on phones (CSS scroll-snap, no JS), stacked on desktop.
            On phones the photo is a framed picture, not the whole screen, so
            the name, price and Add to bag show up without much scrolling. */}
        <div className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 pt-3 lg:grid lg:grid-cols-2 lg:gap-2 lg:overflow-visible lg:px-0 lg:pt-0">
          {(p.images.length ? p.images : [null]).map((img, i) => (
            <div
              key={img ?? i}
              className={`aspect-[3/4] shrink-0 snap-start overflow-hidden rounded-2xl bg-secondary lg:rounded-none ${p.images.length > 1 ? 'w-[72%] sm:w-[46%]' : 'mx-auto w-[80%] sm:w-[60%]'} lg:mx-0 lg:w-auto ${i === 0 ? 'lg:col-span-2' : ''}`}
            >
              <ProductImage
                src={img}
                alt={`${p.name}${i ? ` — photo ${i + 1}` : ''}`}
                sizes="(min-width: 1024px) 50vw, (min-width: 640px) 60vw, 80vw"
                widths={[480, 720, 960]}
                priority={i === 0}
              />
            </div>
          ))}
        </div>
        {p.images.length > 1 && (
          <p className="px-4 pt-2 text-[11px] text-muted-foreground lg:hidden">
            Swipe for {p.images.length - 1} more photo{p.images.length > 2 ? 's' : ''} →
          </p>
        )}

        <div className="px-4 pt-5 lg:sticky lg:top-40 lg:self-start lg:px-0 lg:pt-0">
          {p.category && (
            <Link href={`/shop?c=${p.category.slug}`} className="eyebrow">
              {p.category.name}
            </Link>
          )}
          <h1 className="mt-1 text-[32px] leading-tight">{p.name}</h1>
          {p.nameNe && <Ne className="text-sm">{p.nameNe}</Ne>}

          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-xl font-medium">{formatPrice(p.price)}</span>
            {off > 0 && (
              <>
                <span className="text-sm text-muted-foreground line-through">{formatPrice(p.compareAtPrice!)}</span>
                <span className="text-xs font-medium text-accent">{off}% off</span>
              </>
            )}
          </div>

          <div className="mt-6">
            <ProductBuy
              product={{ id: p.id, slug: p.slug, name: p.name, price: p.price, image: p.images[0] ?? null }}
              variants={p.variants.map((v) => ({
                id: v.id,
                size: v.size,
                color: v.color,
                colorHex: v.colorHex,
                stock: v.stock,
              }))}
              whatsapp={s.whatsapp}
              viber={s.viber}
              url={url}
              hasSizeChart={!!p.sizeChart?.rows.length}
            />
          </div>

          {/* Delivery promise */}
          {activeZones.length > 0 && (
            <div className="mt-6 flex gap-3 border bg-card p-4 text-sm">
              <Truck className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.5} />
              <div>
                <p className="font-medium">
                  {activeZones[0].eta} delivery in {activeZones.map((z) => z.name).join(', ')}
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {activeZones[0].fee === 0 ? 'Free delivery' : `Delivery ${formatPrice(activeZones[0].fee)}`}
                  {' · '}Cash, eSewa or Khalti at your door
                </p>
              </div>
            </div>
          )}

          <div className="mt-6 divide-y border-y">
            {p.description && (
              <Panel title="Details" open>
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/85">{p.description}</p>
                {p.fabric && <p className="mt-3 text-sm"><span className="text-muted-foreground">Fabric:</span> {p.fabric}</p>}
              </Panel>
            )}
            {p.sizeChart && p.sizeChart.rows.length > 0 && (
              <Panel id="size-chart" title="Size chart (cm)" ne="साइज चार्ट">
                <div className="-mx-1 overflow-x-auto">
                  <table className="w-full text-center text-sm">
                    <thead>
                      <tr className="border-b">
                        {p.sizeChart.headers.map((h) => (
                          <th key={h} className="px-2 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {p.sizeChart.rows.map((r, i) => (
                        <tr key={i} className="border-b last:border-0">
                          {r.map((c, j) => (
                            <td key={j} className={`px-2 py-2 ${j === 0 ? 'font-medium' : ''}`}>
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Garment measurements in centimetres. Between sizes? Message us your height and usual size.
                </p>
              </Panel>
            )}
            <Panel title="Try at home" ne="घरमै लगाएर हेर्नुहोस्" open={!p.description}>
              <PolicyList text={s.tryAtHomePolicy} />
            </Panel>
            <Panel title="Exchange & returns" ne="साटफेर र फिर्ता">
              <PolicyList text={s.exchangePolicy} />
            </Panel>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="px-4 pt-14 lg:px-0">
          <h2 className="mb-5 text-2xl">You may also like</h2>
          <ProductGrid products={related} />
        </section>
      )}
      {/* room for the mobile sticky bar */}
      <div className="h-16 lg:hidden" />
    </div>
  );
}

function Panel({
  id,
  title,
  ne,
  open,
  children,
}: {
  id?: string;
  title: string;
  ne?: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details id={id} open={open} className="group scroll-mt-40">
      <summary className="flex items-center justify-between py-4 text-sm font-medium">
        <span>
          {title} {ne && <Ne className="ml-1 text-xs">{ne}</Ne>}
        </span>
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}
