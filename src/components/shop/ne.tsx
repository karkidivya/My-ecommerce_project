import { cn } from '@/lib/utils';

/** Secondary Nepali text shown beside the English. */
export function Ne({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span lang="ne" className={cn('font-sans font-normal text-muted-foreground', className)}>
      {children}
    </span>
  );
}
