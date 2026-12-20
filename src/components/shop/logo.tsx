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

/** Nepal's flag, drawn small (flag emoji don't show on Windows). */
export function NepalFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 23 30" aria-hidden="true" className={cn('h-3 w-auto shrink-0', className)}>
      <path d="M0 0 L22.5 13.6 H8.4 L22.5 30 H0 Z" fill="#003893" />
      <path d="M1.5 2.7 L17.4 12.3 H5.3 L19.3 28.5 H1.5 Z" fill="#DC143C" />
      <path d="M3.6 6.6 a2.9 2.9 0 0 0 5.6 0 a2.9 2.3 0 0 1 -5.6 0 Z" fill="#fff" />
      <polygon
        points="6.40,8.30 6.80,8.95 7.55,8.80 7.40,9.50 8.05,9.90 7.40,10.30 7.55,11.00 6.80,10.85 6.40,11.50 6.00,10.85 5.25,11.00 5.40,10.30 4.75,9.90 5.40,9.50 5.25,8.80 6.00,8.95"
        fill="#fff"
      />
      <polygon
        points="6.60,18.00 7.14,19.37 8.30,18.46 8.08,19.92 9.54,19.70 8.63,20.86 10.00,21.40 8.63,21.94 9.54,23.10 8.08,22.88 8.30,24.34 7.14,23.43 6.60,24.80 6.06,23.43 4.90,24.34 5.12,22.88 3.66,23.10 4.57,21.94 3.20,21.40 4.57,20.86 3.66,19.70 5.12,19.92 4.90,18.46 6.06,19.37"
        fill="#fff"
      />
    </svg>
  );
}

/** Emblem + shop name, for the header. The small line under the name shows
 *  Nepal's flag with `sub` (pass null to hide it). */
export function Logo({
  name,
  sub = 'Nepal & World',
  className,
  size = 'md',
}: {
  name: string;
  sub?: string | null;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={size === 'lg' ? 'h-16 w-16' : size === 'sm' ? 'h-10 w-10' : 'h-14 w-14 sm:h-16 sm:w-16'} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-serif font-semibold tracking-[0.01em] text-brand',
            size === 'lg' ? 'text-[34px]' : size === 'sm' ? 'text-xl' : 'text-[30px] sm:text-[34px]'
          )}
        >
          {name}
        </span>
        {sub && (
          <span className="mt-1.5 flex items-center gap-1.5 text-[9px] uppercase tracking-[0.28em] text-foreground/70">
            <NepalFlag className="h-3.5" />
            {sub}
          </span>
        )}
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
