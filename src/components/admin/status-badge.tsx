import type { OrderStatus } from '@/lib/db/schema';
import { STATUS_LABEL } from '@/lib/orders';
import { cn } from '@/lib/utils';

const STYLE: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-sky-100 text-sky-900',
  delivered: 'bg-emerald-100 text-emerald-900',
  returned: 'bg-rose-100 text-rose-900',
  cancelled: 'bg-muted text-muted-foreground',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn('inline-block rounded-sm px-2 py-0.5 text-[11px] font-medium', STYLE[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}
