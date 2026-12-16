import { Truck, Shirt, RefreshCw, Wallet } from 'lucide-react';

const ITEMS = [
  { icon: Truck, en: 'Same-day delivery', ne: 'सोही दिन डेलिभरी' },
  { icon: Shirt, en: 'Try at home', ne: 'घरमै लगाएर हेर्नुहोस्' },
  { icon: RefreshCw, en: 'Easy exchange', ne: 'सजिलो साटफेर' },
  { icon: Wallet, en: 'Pay on delivery', ne: 'डेलिभरीमा भुक्तानी' },
];

export function TrustStrip() {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden border-y bg-border sm:grid-cols-4">
      {ITEMS.map(({ icon: Icon, en, ne }) => (
        <div key={en} className="flex items-center gap-3 bg-background px-4 py-3.5">
          <Icon className="h-5 w-5 shrink-0 text-accent" strokeWidth={1.4} />
          <div className="leading-tight">
            <p className="text-[13px] font-medium">{en}</p>
            <p lang="ne" className="text-[11px] text-muted-foreground">
              {ne}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
