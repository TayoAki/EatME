import { z } from 'zod';

import { ageFromDateOfBirth, bmiFloorKg } from './nutrition';

/**
 * Onboarding answers and the AI-generated nutrition plan.
 * Shared by the app (onboarding screens), the API routes and the Trigger.dev tasks.
 */

export const GENDERS = ['male', 'female', 'other'] as const;
export const GOALS = ['lose', 'maintain', 'gain'] as const;
export const ACTIVITY_LEVELS = ['sedentary', 'light', 'active', 'very_active'] as const;
export const DIETS = ['classic', 'pescatarian', 'vegetarian', 'vegan'] as const;
export const UNIT_SYSTEMS = ['metric', 'imperial'] as const;
export const PLAN_SOURCES = ['ai', 'formula'] as const;

export type Gender = (typeof GENDERS)[number];
export type Goal = (typeof GOALS)[number];
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];
export type Diet = (typeof DIETS)[number];
export type UnitSystem = (typeof UNIT_SYSTEMS)[number];
export type PlanSource = (typeof PLAN_SOURCES)[number];

export const MIN_WEEKLY_GOAL_KG = 0.1;
/** At most 1 kg a week (the safer-limits rule before launch). */
export const MAX_WEEKLY_GOAL_KG = 1;
export const DEFAULT_WEEKLY_GOAL_KG = 0.5;

/** Minimum age in the Terms of Service; the birthday pickers stop at these ages too. */
export const MIN_AGE = 18;

/** The lowest goal weight for weight loss: a BMI of 18.5 for this height, rounded up to 0.1 kg. */
export function lowestGoalWeightKg(heightCm: number) {
  return Math.ceil(bmiFloorKg(heightCm) * 10) / 10;
}

/** Whether a weight-loss goal is possible at all: at least 0.5 kg above the lowest goal weight. */
export function canLoseWeight(weightKg: number, heightCm: number) {
  return weightKg - 0.5 >= lowestGoalWeightKg(heightCm);
}

export const lowGoalMessage = (heightCm: number) =>
  `For your height, Weight Class keeps weight-loss goals at ${lowestGoalWeightKg(heightCm)} kg or more (a BMI of 18.5).`;
export const MAX_AGE = 100;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a YYYY-MM-DD date');

export const dateOfBirthSchema = isoDate
  .refine((value) => ageFromDateOfBirth(value) >= MIN_AGE, `You must be at least ${MIN_AGE} years old to use Weight Class`)
  .refine((value) => ageFromDateOfBirth(value) <= MAX_AGE, 'Enter a valid date of birth');

const onboardingAnswersObject = z.object({
  gender: z.enum(GENDERS),
  dateOfBirth: dateOfBirthSchema,
  heightCm: z.number().min(100).max(250),
  weightKg: z.number().min(30).max(300),
  goal: z.enum(GOALS),
  targetWeightKg: z.number().min(30).max(300),
  activityLevel: z.enum(ACTIVITY_LEVELS),
  weeklyGoalKg: z.number().min(0).max(MAX_WEEKLY_GOAL_KG),
  diet: z.enum(DIETS),
  unitSystem: z.enum(UNIT_SYSTEMS),
});

/** No weight-loss goal below a BMI of 18.5 (the safer-limits rule before launch). */
function safeGoal(answers: { goal: Goal; targetWeightKg: number; heightCm: number }, ctx: z.RefinementCtx) {
  if (answers.goal === 'lose' && answers.targetWeightKg < lowestGoalWeightKg(answers.heightCm)) {
    ctx.addIssue({ code: 'custom', path: ['targetWeightKg'], message: lowGoalMessage(answers.heightCm) });
  }
}

export const onboardingAnswersSchema = onboardingAnswersObject.superRefine(safeGoal);
export type OnboardingAnswers = z.infer<typeof onboardingAnswersSchema>;

export const nutritionPlanSchema = z.object({
  calories: z.number().int().min(800).max(7000),
  proteinG: z.number().int().min(0).max(500),
  carbsG: z.number().int().min(0).max(1000),
  fatG: z.number().int().min(0).max(400),
  summary: z.string().max(600),
  source: z.enum(PLAN_SOURCES),
});
export type NutritionPlan = z.infer<typeof nutritionPlanSchema>;

/** Body of `POST /api/plan`: the answers, and whether the person allowed AI (else the formula plan). */
export const planRequestSchema = onboardingAnswersObject.extend({ aiConsent: z.boolean().optional() }).superRefine(safeGoal);

/**
 * The AI consent wording that names menus (What to order, v2.5). People who agreed to the earlier
 * wording (meal photos, descriptions and notes) see the new one once, before their first menu scan.
 */
export const MENU_CONSENT_VERSION = 2;

/**
 * "How did you hear about Weight Class?" (v2.8, the last onboarding question, optional): saved on the account with the
 * plan (`users.referral_source`) to see where people find Weight Class. Never sent to AI, never shared.
 */
export const REFERRAL_SOURCES = [
  'tiktok',
  'instagram',
  'youtube',
  'facebook',
  'reddit',
  'search',
  'ai_assistant',
  'app_store',
  'friend',
  'other',
] as const;
export type ReferralSource = (typeof REFERRAL_SOURCES)[number];

export const REFERRAL_LABELS: Record<ReferralSource, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  youtube: 'YouTube',
  facebook: 'Facebook',
  reddit: 'Reddit',
  search: 'Google or another search engine',
  ai_assistant: 'ChatGPT or another AI assistant',
  app_store: 'App Store',
  friend: 'A friend or family member',
  other: 'Somewhere else',
};

/**
 * Body of `POST /api/onboarding`. `aiConsent`: the choice on the AI consent screen;
 * `aiConsentVersion`: the wording it showed (`MENU_CONSENT_VERSION` names menus).
 */
export const saveOnboardingSchema = z.object({
  answers: onboardingAnswersSchema,
  plan: nutritionPlanSchema,
  timezone: z.string().min(1).max(100),
  aiConsent: z.boolean().optional(),
  aiConsentVersion: z.number().int().min(1).max(MENU_CONSENT_VERSION).optional(),
  referralSource: z.enum(REFERRAL_SOURCES).optional(),
  /**
   * "hard": this app shows the hard paywall (a store build that can sell Premium). With the server's switch on, the
   * new account then needs Premium; older apps never send it, so their new accounts stay on the free plan.
   */
  paywall: z.literal('hard').optional(),
});
export type SaveOnboardingBody = z.infer<typeof saveOnboardingSchema>;

export const GENDER_LABELS: Record<Gender, string> = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
};

export const GOAL_LABELS: Record<Goal, string> = {
  lose: 'Lose weight',
  maintain: 'Maintain',
  gain: 'Gain weight',
};

export const ACTIVITY_LABELS: Record<ActivityLevel, { title: string; description: string }> = {
  sedentary: { title: 'Sedentary', description: 'Little or no exercise' },
  light: { title: 'Lightly active', description: '1–3 workouts per week' },
  active: { title: 'Active', description: '3–5 workouts per week' },
  very_active: { title: 'Very active', description: '6+ workouts per week' },
};

export const DIET_LABELS: Record<Diet, string> = {
  classic: 'Classic',
  pescatarian: 'Pescatarian',
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
};
