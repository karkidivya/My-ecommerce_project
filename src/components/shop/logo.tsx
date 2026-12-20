import { cn } from '@/lib/utils';

/** Serin Charm monogram: an "SC" ring with a small charm diamond on top. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={cn('h-9 w-9 shrink-0', className)}>
      <circle cx="24" cy="25" r="20.5" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <circle cx="24" cy="25" r="17.6" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.45" />
      <path d="M24 0.8l3.2 4-3.2 4-3.2-4z" className="fill-accent" />
      <text
        x="24"
        y="31.4"
        textAnchor="middle"
        fontFamily="var(--font-serif), Georgia, serif"
        fontSize="19"
        fontStyle="italic"
        fontWeight="600"
        fill="currentColor"
        letterSpacing="-0.5"
      >
        SC
      </text>
    </svg>
  );
}

/** Monogram + shop name. `sub` adds the small line under the name. */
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
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={size === 'lg' ? 'h-12 w-12' : size === 'sm' ? 'h-7 w-7' : 'h-9 w-9'} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-serif font-semibold uppercase tracking-[0.18em]',
            size === 'lg' ? 'text-[28px]' : size === 'sm' ? 'text-base' : 'text-[22px]'
          )}
        >
          {name}
        </span>
        {sub && <span className="mt-1 text-[8.5px] uppercase tracking-[0.32em] opacity-60">{sub}</span>}
      </span>
    </span>
  );
}
