import { z } from 'zod';
import { db } from '@/lib/db';
import { events } from '@/lib/db/schema';

const Body = z.object({
  type: z.enum(['whatsapp_click', 'viber_click', 'popup_view', 'popup_click']),
  productId: z.string().uuid().nullable().optional(),
  source: z.string().max(20).nullable().optional(),
});

// Records taps on the WhatsApp / Viber order buttons (sent via sendBeacon).
export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(JSON.parse(await req.text()));
    if (parsed.success) {
      await db.insert(events).values({
        type: parsed.data.type,
        productId: parsed.data.productId ?? null,
        source: parsed.data.source ?? null,
      });
    }
  } catch (err) {
    console.error('track failed', err);
  }
  return new Response(null, { status: 204 });
}
