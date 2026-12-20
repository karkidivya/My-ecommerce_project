import { cn } from '@/lib/utils';

// Brand artwork lives in public/brand (made from the owner's logo files):
//   mark-96/192.webp  round emblem, transparent background
//   logo-480/960.webp full logo with name and "Shop · Style · Shine", on its cream paper (3:2)

/** Round emblem (hair, bow, pearl earring). Decorative: pair it with the shop name. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src="/brand/mark-96.webp"
      srcSet="/brand/mark-96.webp 1x, /brand/mark-192.webp 2x"
      width={96}
      height={96}
      alt=""
      aria-hidden="true"
      decoding="async"
      className={cn('h-10 w-10 shrink-0 object-contain', className)}
    />
  );
}

/** Emblem + shop name, for the header. `sub` adds the small line under the name. */
export function Logo({
  name,
  sub = 'Gaighat · Udayapur',
  className,
  size = 'md',
}: {
  name: string;
  sub?: string | null;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark className={size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-8 w-8' : 'h-11 w-11'} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-serif font-semibold tracking-[0.01em] text-brand',
            size === 'lg' ? 'text-[32px]' : size === 'sm' ? 'text-lg' : 'text-[27px]'
          )}
        >
          {name}
        </span>
        {sub && <span className="mt-1 text-[8.5px] uppercase tracking-[0.32em] opacity-60">{sub}</span>}
      </span>
    </span>
  );
}

/** The full logo picture (emblem, "Serin Charm", tagline) on its cream paper. */
export function LogoFull({
  name,
  className,
  lazy = false,
}: {
  name: string;
  className?: string;
  lazy?: boolean;
}) {
  return (
    <img
      src="/brand/logo-480.webp"
      srcSet="/brand/logo-480.webp 480w, /brand/logo-960.webp 960w"
      sizes="(min-width: 640px) 288px, 256px"
      width={480}
      height={320}
      alt={`${name} — Shop · Style · Shine`}
      loading={lazy ? 'lazy' : undefined}
      decoding="async"
      className={cn('h-auto w-64 rounded-2xl sm:w-72', className)}
    />
  );
}
