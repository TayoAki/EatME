import { eq, sql } from 'drizzle-orm';

import { db } from '@/db';
import { users } from '@/db/schema';

import { describeError } from './log';

/** Intl's id for a zone, which resolves aliases: "Asia/Kolkata" and "Asia/Calcutta" are both "Asia/Calcutta". */
function intlId(timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

type KnownZones = {
  /** Lower-case name → Postgres's spelling. */
  byName: Map<string, string>;
  /** Intl's id → the name Postgres keeps for that zone ("Asia/Calcutta" → "Asia/Kolkata"). */
  byIntlId: Map<string, string>;
};

let known: Promise<KnownZones> | null = null;

/**
 * The zones Postgres's `at time zone` accepts (`pg_timezone_names`) that Intl accepts too, read once per process.
 * Node and Postgres each carry their own copy of the time zone database and disagree on old names: Node prefers
 * "Asia/Calcutta" and "Europe/Kiev", while Postgres on Debian and Ubuntu knows only "Asia/Kolkata" and "Europe/Kyiv".
 * A stored name Postgres doesn't know fails every day query for that account (error 22023, 16 November 2026).
 */
function knownZones() {
  known ??= db
    .execute<{ name: string }>(sql`select name from pg_timezone_names`)
    .then(({ rows }) => {
      const byName = new Map<string, string>();
      const byIntlId = new Map<string, string>();
      for (const { name } of rows) {
        const id = intlId(name);
        if (!id) continue; // Postgres-only names such as "Factory" or "posixrules"
        byName.set(name.toLowerCase(), name);
        if (/^(posix|right)\//.test(name)) continue;
        // Intl's own name wins; otherwise the first region/city name for the zone.
        if (name === id || (!byIntlId.has(id) && name.includes('/'))) byIntlId.set(id, name);
      }
      return { byName, byIntlId };
    })
    .catch((error: unknown) => {
      known = null;
      throw error;
    });
  return known;
}

/** UTC offsets on the 1st of each of the next 12 months ("GMT-03:00,…"): zones that match keep the same days. */
function offsets(timeZone: string, from: Date) {
  const format = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' });
  return Array.from({ length: 12 }, (_, i) => {
    const at = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + i, 1, 12));
    return format.formatToParts(at).find((part) => part.type === 'timeZoneName')?.value ?? '';
  }).join(',');
}

/**
 * The zone to store for `timeZone`, in a spelling both Node and Postgres accept: the name itself; else the same zone
 * under the name Postgres keeps ("Asia/Calcutta" → "Asia/Kolkata"); else, for a zone newer than Postgres's copy of
 * the database, one with the same UTC offsets for the coming year, from the same region when there is one. Null for
 * a name Node doesn't know either.
 */
export async function usableTimeZone(timeZone: string): Promise<string | null> {
  const id = intlId(timeZone);
  if (!id) return null;
  const { byName, byIntlId } = await knownZones();
  const same = byName.get(timeZone.toLowerCase()) ?? byIntlId.get(id);
  if (same) return same;
  const now = new Date();
  const wanted = offsets(timeZone, now);
  const region = id.split('/')[0];
  let elsewhere: string | null = null;
  for (const name of new Set(byIntlId.values())) {
    if (offsets(name, now) !== wanted) continue;
    if (name.split('/')[0] === region) return name;
    elsewhere ??= name;
  }
  return elsewhere;
}

/**
 * The account's stored zone, fixed when Postgres can't use it (a name saved before `usableTimeZone` checked writes, or
 * one Postgres stopped knowing after an update). The fix is saved, so the account's day queries work again.
 */
export async function repairTimeZone(userId: string, stored: string): Promise<string> {
  let zone: string;
  try {
    zone = (await usableTimeZone(stored)) ?? 'UTC';
  } catch (error) {
    console.warn(`[time zone] could not check "${stored}": ${describeError(error)}`);
    return stored;
  }
  if (zone === stored) return stored;
  await db.update(users).set({ timezone: zone }).where(eq(users.id, userId));
  console.warn(`[time zone] "${stored}" doesn't work in Postgres's day queries: saved "${zone}" instead`);
  return zone;
}
