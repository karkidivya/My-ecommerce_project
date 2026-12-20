import { eq, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { settings as settingsTable } from '@/lib/db/schema';

/**
 * Merges `patch` into the stored settings, so a page that edits only some
 * keys (Settings, Home page) never wipes the others.
 */
export async function saveSettingsPatch(patch: Record<string, string | number>) {
  const [row] = await db.select().from(settingsTable).where(eq(settingsTable.id, 1));
  const data = { ...((row?.data ?? {}) as Record<string, unknown>), ...patch };
  await db
    .insert(settingsTable)
    .values({ id: 1, data })
    .onConflictDoUpdate({ target: settingsTable.id, set: { data, updatedAt: sql`now()` } });
}
