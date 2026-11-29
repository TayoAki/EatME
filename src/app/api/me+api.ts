import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { users } from '@/db/schema';
import { aiConsentValues } from '@/lib/server/ai-consent';
import { deleteUserData } from '@/lib/server/account';
import { requireUserId } from '@/lib/server/auth';
import { toProfile } from '@/lib/server/dto';
import { handle, HttpError, readJson } from '@/lib/server/http';
import { localDate } from '@/lib/server/streak';
import { repairTimeZone, usableTimeZone } from '@/lib/server/time-zone';
import { ensureStartingWeight, logWeight } from '@/lib/server/weights';
import { minimumCalories, type MacroTargets } from '@/shared/nutrition';
import { lowestGoalWeightKg, lowGoalMessage } from '@/shared/onboarding';
import { updateProfileSchema, type UpdateProfileBody } from '@/shared/user';

const TARGET_FIELDS = {
  dailyCalories: 'calories',
  dailyProteinG: 'proteinG',
  dailyCarbsG: 'carbsG',
  dailyFatG: 'fatG',
} as const satisfies Record<string, keyof MacroTargets>;

type User = typeof users.$inferSelect;

/**
 * Calorie and macro goals: `null` goes back to the plan's value. The plan's targets are kept the
 * first time the user changes them, and the calorie goal never goes below the safety floor.
 */
function targetChanges(user: User, body: UpdateProfileBody) {
  const fields = (Object.keys(TARGET_FIELDS) as (keyof typeof TARGET_FIELDS)[]).filter((f) => body[f] !== undefined);
  if (fields.length === 0) return {};

  const plan: MacroTargets | null =
    user.planTargets ??
    (user.dailyCalories && user.dailyProteinG && user.dailyCarbsG !== null && user.dailyFatG
      ? { calories: user.dailyCalories, proteinG: user.dailyProteinG, carbsG: user.dailyCarbsG, fatG: user.dailyFatG }
      : null);
  if (!plan) throw new HttpError(409, 'Finish onboarding before changing your goals.');

  const changes: Partial<User> = { planTargets: plan };
  for (const field of fields) changes[field] = body[field] ?? plan[TARGET_FIELDS[field]];

  const floor = minimumCalories(body.gender ?? user.gender);
  if (changes.dailyCalories !== undefined && changes.dailyCalories !== null && changes.dailyCalories < floor) {
    throw new HttpError(
      400,
      `For safety, Weight Class keeps the calorie goal at ${floor.toLocaleString('en-US')} kcal a day or more. A doctor or dietitian can guide you below that.`,
    );
  }
  return changes;
}

/** Current user's profile. `onboardingCompletedAt` stays null until onboarding is saved. */
export const GET = handle(async (request) => {
  const userId = await requireUserId(request);
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  // The app loads this first on every launch: a stored zone Postgres can't use is fixed here.
  if (user) user.timezone = await repairTimeZone(userId, user.timezone);
  return Response.json({ user: user ? toProfile(user) : null });
});

/** Personal details edits and time zone updates. */
export const PATCH = handle(async (request) => {
  const userId = await requireUserId(request);
  const body = updateProfileSchema.parse(await readJson(request));
  if (body.timezone !== undefined) {
    // The device's name for its zone, stored in a spelling Postgres's day queries accept too.
    const zone = await usableTimeZone(body.timezone);
    if (!zone) throw new HttpError(400, 'Unknown time zone');
    body.timezone = zone;
  }
  if (Object.keys(body).length === 0) throw new HttpError(400, 'Nothing to update');

  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user) throw new HttpError(404, 'Profile not found');
  // A weight-loss goal never goes below a BMI of 18.5.
  const heightCm = body.heightCm ?? user.heightCm;
  if (body.targetWeightKg !== undefined && (body.goal ?? user.goal) === 'lose' && heightCm && body.targetWeightKg < lowestGoalWeightKg(heightCm)) {
    throw new HttpError(400, lowGoalMessage(heightCm));
  }
  const { dailyCalories, dailyProteinG, dailyCarbsG, dailyFatG, preferences, aiConsent, aiConsentVersion, ...rest } = body;
  const targets = targetChanges(user, { ...rest, dailyCalories, dailyProteinG, dailyCarbsG, dailyFatG });

  // A new weight in Personal details is today's weigh-in (after keeping the starting weight).
  if (rest.weightKg !== undefined) await ensureStartingWeight(user);
  const [row] = await db
    .update(users)
    .set({
      ...rest,
      ...targets,
      ...(preferences ? { preferences: { ...user.preferences, ...preferences } } : {}),
      ...(aiConsent !== undefined ? aiConsentValues(aiConsent, aiConsentVersion) : {}),
    })
    .where(eq(users.id, userId))
    .returning();
  if (rest.weightKg !== undefined && row.onboardingCompletedAt) {
    await logWeight(userId, localDate(new Date(), row.timezone), rest.weightKg);
  }
  return Response.json({ user: toProfile(row) });
});

/** Delete account (required by the App Store): photos, meals, sessions, password and profile. */
export const DELETE = handle(async (request) => {
  const userId = await requireUserId(request);
  const result = await deleteUserData(userId);
  return Response.json({ deleted: true, ...result });
});
