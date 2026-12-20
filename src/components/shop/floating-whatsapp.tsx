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
        onProduct ? 'bottom-24 lg:bottom-6' : 'bottom-5 sm:bottom-6'
      )}
    >
      <span aria-hidden className="absolute inset-0 rounded-full bg-[#25d366] [animation:wa-ring_2.4s_ease-out_infinite]" />
      <span className="btn btn-whatsapp relative h-14 w-14 shadow-lift sm:w-auto sm:px-5">
        <WhatsAppIcon className="h-7 w-7 sm:h-6 sm:w-6" />
        <span className="hidden text-sm sm:inline">Chat with us</span>
      </span>
    </a>
  );
}
