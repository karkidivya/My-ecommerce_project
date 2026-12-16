import Link from 'next/link';
import type { CardProduct } from '@/lib/catalog';
import { formatPrice } from '@/lib/utils';
import { ProductImage } from './product-image';

export function ProductCard({ p, priority }: { p: CardProduct; priority?: boolean }) {
  return (
    <Link href={`/p/${p.slug}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden bg-secondary">
        <ProductImage
          src={p.image}
          alt={p.name}
          sizes="(min-width: 1024px) 25vw, 50vw"
          priority={priority}
          className={p.soldOut ? 'opacity-60 grayscale-[30%]' : 'transition-transform duration-500 group-hover:scale-[1.03]'}
        />
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {p.soldOut ? (
            <span className="bg-background/95 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider">
              Sold out
            </span>
          ) : p.isNew ? (
            <span className="bg-foreground px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-background">
              New
            </span>
          ) : null}
          {p.fewLeft && (
            <span className="bg-accent px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-accent-foreground">
              Few left
            </span>
          )}
        </div>
      </div>
      <div className="pt-2.5 pb-1">
        <h3 className="font-sans text-[13px] font-normal leading-snug line-clamp-2">{p.name}</h3>
        {p.nameNe && (
          <p lang="ne" className="text-[12px] text-muted-foreground line-clamp-1">
            {p.nameNe}
          </p>
        )}
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-sm font-medium">{formatPrice(p.price)}</span>
          {p.compareAtPrice && p.compareAtPrice > p.price && (
            <span className="text-xs text-muted-foreground line-through">
              {formatPrice(p.compareAtPrice)}
            </span>
          )}
        </div>
        {(p.colors.length > 1 || p.sizes.length > 0) && (
          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
            {p.colors.length > 1 && (
              <span className="flex -space-x-0.5">
                {p.colors.slice(0, 5).map((c) => (
                  <span
                    key={c.name}
                    title={c.name}
                    className="h-2.5 w-2.5 rounded-full border border-foreground/15"
                    style={{ background: c.hex || '#ccc' }}
                  />
                ))}
              </span>
            )}
            {p.sizes.length > 0 && <span>{p.sizes.join(' · ')}</span>}
          </div>
        )}
      </div>
    </Link>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: { products: CardProduct[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} p={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}
