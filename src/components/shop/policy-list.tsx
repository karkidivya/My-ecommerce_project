import { Check } from 'lucide-react';
import { policyLines } from '@/lib/settings';

export function PolicyList({ text }: { text: string }) {
  return (
    <ul className="space-y-2">
      {policyLines(text).map((line) => (
        <li key={line} className="flex gap-2.5 text-sm leading-relaxed text-foreground/85">
          <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={2} />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}
