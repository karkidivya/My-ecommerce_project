'use client';

import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { WhatsAppIcon } from './chat-icons';

/** Always-visible WhatsApp chat button, bottom-right. */
export function FloatingWhatsApp({ href }: { href: string }) {
  const path = usePathname();
  // Product pages have a sticky "Add to bag" bar on phones; sit above it.
  const onProduct = path.startsWith('/p/');
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      aria-label="Chat with us on WhatsApp"
      onClick={() => {
        try {
          navigator.sendBeacon?.('/api/track', JSON.stringify({ type: 'whatsapp_click', source: localStorage.getItem('ph_src') }));
        } catch {}
      }}
      className={cn(
        'group fixed right-4 z-30 sm:right-6',
        onProduct ? 'bottom-24 lg:bottom-6' : 'bottom-4 sm:bottom-6'
      )}
    >
      <span aria-hidden className="absolute inset-0 rounded-full bg-[#25d366] [animation:wa-ring_2.4s_ease-out_infinite]" />
      <span className="btn btn-whatsapp relative h-12 w-12 shadow-lift sm:h-11 sm:w-auto sm:gap-1.5 sm:px-4">
        <WhatsAppIcon className="h-6 w-6 sm:h-5 sm:w-5" />
        <span className="hidden text-[13px] sm:inline">Chat with us</span>
      </span>
    </a>
  );
}
