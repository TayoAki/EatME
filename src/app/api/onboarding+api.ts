import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { users } from '@/db/schema';
import { aiConsentValues } from '@/lib/server/ai-consent';
import { requireUserId } from '@/lib/server/auth';
import { hardPaywallEnabled } from '@/lib/server/billing';
import { toProfile } from '@/lib/server/dto';
import { handle, HttpError, readJson } from '@/lib/server/http';
import { usableTimeZone } from '@/lib/server/time-zone';
import { formulaPlan, minimumCalories } from '@/shared/nutrition';
import { saveOnboardingSchema } from '@/shared/onboarding';

/** Saves the onboarding answers + the AI plan right after sign-up (the account row already exists). */
export const POST = handle(async (request) => {
  const userId = await requireUserId(request);
  const { answers, plan: sentPlan, timezone, aiConsent, aiConsentVersion, referralSource, paywall } = saveOnboardingSchema.parse(
    await readJson(request),
  );
  // The hard paywall applies from an account's first plan, and only when its app shows the paywall: accounts made
  // before it, or from an older app, keep the free plan (PLAN.md → Premium).
  const existing = await db.query.users.findFirst({ where: eq(users.id, userId), columns: { onboardingCompletedAt: true } });
  const hardPaywall = paywall === 'hard' && !!existing && !existing.onboardingCompletedAt && hardPaywallEnabled();
  // The plan comes from the app: never store one below the safety floor.
  const plan = sentPlan.calories >= minimumCalories(answers.gender) ? sentPlan : formulaPlan(answers);
  // A zone the day queries can't use would break the account from its first screen: UTC instead.
  const zone = (await usableTimeZone(timezone)) ?? 'UTC';
  if (zone !== timezone) console.warn(`[time zone] onboarding: "${timezone}" saved as "${zone}"`);

  const [row] = await db
    .update(users)
    .set({
      gender: answers.gender,
      dateOfBirth: answers.dateOfBirth,
      heightCm: answers.heightCm,
      weightKg: answers.weightKg,
      goal: answers.goal,
      targetWeightKg: answers.goal === 'maintain' ? answers.weightKg : answers.targetWeightKg,
      activityLevel: answers.activityLevel,
      weeklyGoalKg: answers.goal === 'maintain' ? 0 : answers.weeklyGoalKg,
      diet: answers.diet,
      unitSystem: answers.unitSystem,
      timezone: zone,
      dailyCalories: plan.calories,
      dailyProteinG: plan.proteinG,
      dailyCarbsG: plan.carbsG,
      dailyFatG: plan.fatG,
      planTargets: { calories: plan.calories, proteinG: plan.proteinG, carbsG: plan.carbsG, fatG: plan.fatG },
      planSource: plan.source,
      planSummary: plan.summary,
      onboardingCompletedAt: new Date(),
      ...(aiConsent !== undefined ? aiConsentValues(aiConsent, aiConsentVersion) : {}),
      // Optional: a skipped question never clears an earlier answer.
      ...(referralSource ? { referralSource } : {}),
      ...(hardPaywall ? { subscriptionRequired: true } : {}),
    })
    .where(eq(users.id, userId))
    .returning();
  if (!row) throw new HttpError(404, 'Account not found. Please sign in again.');

  return Response.json({ user: toProfile(row) });
});
