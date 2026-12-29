import { headers } from 'next/headers';
import { and, count, eq, gte, lt } from 'drizzle-orm';
import { db } from '@/lib/db';
import { events } from '@/lib/db/schema';

// Admin login lockout: after MAX_FAILS wrong passwords from one connection
// within WINDOW_MS, that connection can't log in until the window has passed.
// Failures are stored as 'login_fail' events; the address is kept only as a
// salted hash, never in plain form.
export const MAX_FAILS = 5;
export const WINDOW_MS = 15 * 60 * 1000;

/** A short, salted hash of the visitor's IP address. */
export async function loginClientKey(): Promise<string> {
  const h = await headers();
  const ip = h.get('cf-connecting-ip') || h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
  const salt = process.env.JWT_SECRET || 'serin-charm';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${ip}`));
  return 'ip:' + [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function windowStart() {
  return new Date(Date.now() - WINDOW_MS);
}

export async function isLockedOut(key: string): Promise<boolean> {
  const [row] = await db
    .select({ n: count() })
    .from(events)
    .where(and(eq(events.type, 'login_fail'), eq(events.source, key), gte(events.createdAt, windowStart())));
  return (row?.n ?? 0) >= MAX_FAILS;
}

export async function recordLoginFailure(key: string) {
  await db.insert(events).values({ type: 'login_fail', source: key });
  // Housekeeping: old failures aren't needed.
  await db.delete(events).where(and(eq(events.type, 'login_fail'), lt(events.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000))));
}

export async function clearLoginFailures(key: string) {
  await db.delete(events).where(and(eq(events.type, 'login_fail'), eq(events.source, key)));
}
