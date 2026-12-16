import { cld, cldSrcSet } from '@/lib/image';
import { cn } from '@/lib/utils';

interface Props {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  widths?: number[];
  priority?: boolean;
  className?: string;
}

/** Plain <img> with Cloudinary srcset — no client JS, lazy by default. */
export function ProductImage({
  src,
  alt,
  sizes,
  widths = [240, 360, 480, 720],
  priority,
  className,
}: Props) {
  if (!src) {
    return (
      <div
        className={cn(
          'flex h-full w-full items-center justify-center bg-secondary font-serif text-4xl text-muted-foreground/50',
          className
        )}
        aria-label={alt}
        role="img"
      >
        P
      </div>
    );
  }
  return (
    <img
      src={cld(src, widths[Math.min(1, widths.length - 1)])}
      srcSet={cldSrcSet(src, widths)}
      sizes={sizes}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={cn('h-full w-full object-cover', className)}
    />
  );
}
