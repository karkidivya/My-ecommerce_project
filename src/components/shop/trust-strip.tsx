import { Truck, Shirt, RefreshCw, Wallet, Sparkles } from 'lucide-react';
import { DEFAULT_SETTINGS, splitLines } from '@/lib/settings';

const ICONS = [Truck, Shirt, RefreshCw, Wallet];

/** Four promises under the hero. Text comes from Admin → Home page ("English | नेपाली" per line). */
export function TrustStrip({ items = DEFAULT_SETTINGS.trustItems }: { items?: string }) {
  const rows = splitLines(items).slice(0, 8);
  if (rows.length === 0) return null;
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden border-y bg-border sm:grid-cols-4">
      {rows.map(([en, ne], i) => {
        const Icon = ICONS[i] ?? Sparkles;
        return (
          <div key={`${en}-${i}`} className="flex items-center gap-3 bg-background px-4 py-3.5">
            <Icon className="h-5 w-5 shrink-0 text-accent" strokeWidth={1.4} />
            <div className="leading-tight">
              <p className="text-[13px] font-medium">{en}</p>
              {ne && (
                <p lang="ne" className="text-[11px] text-muted-foreground">
                  {ne}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
