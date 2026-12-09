import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

import {
  MEAL_CONFIDENCES,
  MEAL_SOURCES,
  MEAL_STATUSES,
  PROCESSING_LEVELS,
  type BaseNutrition,
  type FollowUpState,
} from '@/shared/meals';
import {
  BODY_SIDES,
  GLP1_MEDICATIONS,
  GLP1_SCHEDULES,
  INJECTION_SITES,
  MEDICINE_FORMS,
  type Glp1Settings,
  type Symptom,
} from '@/shared/glp1';
import type { NutrientAmounts } from '@/shared/nutrients';
import { PHOTO_POSES } from '@/shared/body';
import { CHECKIN_REASONS, CHECKIN_STATUSES } from '@/shared/adaptive';
import { CHAIN_ITEM_KINDS, CHAIN_ITEM_STATUSES } from '@/shared/chains';
import { CHAIN_ITEM_REPORT_REASONS, MENU_SCAN_STATUSES, type DishLine, type MenuRef, type ScanDish } from '@/shared/menus';
import type { DraftItem, DraftSlotChoices } from '@/shared/day-draft';
import {
  PRODUCT_REPORT_REASONS,
  PRODUCT_REPORT_STATUSES,
  PRODUCT_SOURCES,
  type ProductReportSnapshot,
} from '@/shared/products';
import type { DrinkRef } from '@/shared/drinks';
import type { RestaurantRef } from '@/shared/restaurants';
import { REPEAT_RESPONSES } from '@/shared/saved-meals';
import { SUPPLEMENT_SCHEDULES } from '@/shared/supplements';
import type { MacroTargets } from '@/shared/nutrition';
import type { Preferences } from '@/shared/user';
import { ACTIVITY_LEVELS, DIETS, GENDERS, GOALS, PLAN_SOURCES, UNIT_SYSTEMS } from '@/shared/onboarding';

// Column names are generated in snake_case (see `casing` in drizzle.config.ts and src/db/index.ts).

export const genderEnum = pgEnum('gender', GENDERS);
export const goalEnum = pgEnum('goal', GOALS);
export const activityLevelEnum = pgEnum('activity_level', ACTIVITY_LEVELS);
export const dietEnum = pgEnum('diet', DIETS);
export const unitSystemEnum = pgEnum('unit_system', UNIT_SYSTEMS);
export const planSourceEnum = pgEnum('plan_source', PLAN_SOURCES);
export const mealStatusEnum = pgEnum('meal_status', MEAL_STATUSES);
export const mealSourceEnum = pgEnum('meal_source', MEAL_SOURCES);
export const mealConfidenceEnum = pgEnum('meal_confidence', MEAL_CONFIDENCES);
export const injectionSiteEnum = pgEnum('injection_site', INJECTION_SITES);
export const bodySideEnum = pgEnum('body_side', BODY_SIDES);
export const glp1MedicationEnum = pgEnum('glp1_medication', GLP1_MEDICATIONS);
export const glp1ScheduleEnum = pgEnum('glp1_schedule', GLP1_SCHEDULES);
export const medicineFormEnum = pgEnum('medicine_form', MEDICINE_FORMS);
export const photoPoseEnum = pgEnum('photo_pose', PHOTO_POSES);
export const checkinStatusEnum = pgEnum('checkin_status', CHECKIN_STATUSES);
export const checkinReasonEnum = pgEnum('checkin_reason', CHECKIN_REASONS);
export const supplementScheduleEnum = pgEnum('supplement_schedule', SUPPLEMENT_SCHEDULES);
export const productSourceEnum = pgEnum('product_source', PRODUCT_SOURCES);
export const processingLevelEnum = pgEnum('processing_level', PROCESSING_LEVELS);
export const repeatResponseEnum = pgEnum('repeat_response', REPEAT_RESPONSES);
export const productReportReasonEnum = pgEnum('product_report_reason', PRODUCT_REPORT_REASONS);
export const productReportStatusEnum = pgEnum('product_report_status', PRODUCT_REPORT_STATUSES);
export const chainItemKindEnum = pgEnum('chain_item_kind', CHAIN_ITEM_KINDS);
export const chainItemStatusEnum = pgEnum('chain_item_status', CHAIN_ITEM_STATUSES);
export const menuScanStatusEnum = pgEnum('menu_scan_status', MENU_SCAN_STATUSES);
export const chainItemReportReasonEnum = pgEnum('chain_item_report_reason', CHAIN_ITEM_REPORT_REASONS);
export const chainItemReportStatusEnum = pgEnum('chain_item_report_status', ['open', 'resolved']);

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/**
 * One row per account. The first columns are Better Auth's user model (created at sign-up),
 * the rest is filled in when the user finishes onboarding.
 */
export const users = pgTable('users', {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),

  // Onboarding answers (always metric)
  gender: genderEnum(),
  dateOfBirth: date({ mode: 'string' }),
  heightCm: doublePrecision(),
  weightKg: doublePrecision(),
  goal: goalEnum(),
  targetWeightKg: doublePrecision(),
  activityLevel: activityLevelEnum(),
  weeklyGoalKg: doublePrecision(),
  diet: dietEnum(),
  unitSystem: unitSystemEnum().notNull().default('metric'),
  /** IANA time zone of the user's device — used for day boundaries and streaks. */
  timezone: text().notNull().default('UTC'),

  // Daily targets: the plan from onboarding, or the user's own numbers (Daily goals)
  dailyCalories: integer(),
  dailyProteinG: integer(),
  dailyCarbsG: integer(),
  dailyFatG: integer(),
  /** The targets the plan suggested, for "Use my plan" after the user changed them. */
  planTargets: jsonb().$type<MacroTargets>(),
  planSource: planSourceEnum(),
  planSummary: text(),
  onboardingCompletedAt: timestamp({ withTimezone: true }),
  /** "How did you hear about Weight Class?" (v2.8, optional, in onboarding): a `REFERRAL_SOURCES` key. Empty = skipped. */
  referralSource: text(),

  // The user's own daily goals. Empty = use the recommended value (src/shared/nutrition.ts).
  dailyFiberG: integer(),
  dailyWaterMl: integer(),

  /** GLP-1 mode: the medicine and its schedule, as the user entered them. Empty = off. */
  glp1: jsonb().$type<Glp1Settings>(),
  /** App preferences, e.g. the food-quality tag experiment (V2). */
  preferences: jsonb().$type<Preferences>().notNull().default({}),
  /**
   * AI consent (Apple 5.1.2(i)): when the person allowed their answers, meal photos and
   * descriptions to go to AI, and the companies the consent screen named. Empty = not allowed.
   */
  aiConsentAt: timestamp({ withTimezone: true }),
  aiConsentProviders: text().array(),
  /** The consent wording they agreed to: 1 named meals, 2 adds menus (What to order). Empty = 1. */
  aiConsentVersion: integer(),
  /**
   * What to order (v2.5, Premium with one free try): the list that was the free try, as
   * "chain:<slug>" or "scan:<id>". It stays open; any other list needs Premium.
   */
  whatToOrderTry: text(),
  /**
   * Hard paywall (PLAN.md → Premium): set when onboarding is saved from an app that shows the paywall while the
   * server's switch is on (`hardPaywallEnabled`). The account then needs Weight Class Premium to use the app, with
   * no free scans or free tries. Accounts made before keep the free plan (Apple 3.1.2(a)).
   */
  subscriptionRequired: boolean().notNull().default(false),
  /**
   * The character (CHARACTER.md, shelved 28 October 2026 for Flamie): the look, name and worn gear someone made while
   * it was in the app. Nothing reads it now; it stays so the character could come back.
   */
  character: jsonb().$type<Record<string, unknown>>(),

  ...timestamps,
});

// Better Auth tables (sign-in sessions, password accounts, verification tokens).

export const sessions = pgTable(
  'sessions',
  {
    id: text().primaryKey(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    token: text().notNull().unique(),
    ipAddress: text(),
    userAgent: text(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (t) => [index('sessions_user_id_idx').on(t.userId)],
);

export const accounts = pgTable(
  'accounts',
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    /** Password hash for email + password sign-in (never the password itself). */
    password: text(),
    ...timestamps,
  },
  (t) => [index('accounts_user_id_idx').on(t.userId)],
);

export const verifications = pgTable(
  'verifications',
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [index('verifications_identifier_idx').on(t.identifier)],
);

export const meals = pgTable(
  'meals',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: mealStatusEnum().notNull().default('analyzing'),
    name: text(),
    calories: integer(),
    proteinG: integer(),
    carbsG: integer(),
    fatG: integer(),
    /** Empty for meals logged before fiber tracking. */
    fiberG: integer(),
    confidence: mealConfidenceEnum(),
    source: mealSourceEnum().notNull().default('photo'),
    isFavorite: boolean().notNull().default(false),
    /** Multiplier of the estimated amount; the columns above already include it. */
    portion: doublePrecision().notNull().default(1),
    /** Unrounded numbers for a portion of 1, so portion changes never drift. */
    baseNutrition: jsonb().$type<BaseNutrition>(),
    /** What the user typed: the description of a text meal, or a note added to a photo. */
    note: text(),
    /** Nutrition labels: the serving the numbers are for, e.g. "1 bar (40 g)". */
    servingSize: text(),
    /** Every nutrient of the meal for a portion of 1, from the foods matched in the database. */
    nutrients: jsonb().$type<NutrientAmounts>(),
    /** Share of the calories that come from database foods (0–1); the rest is the AI's estimate. */
    matchedShare: doublePrecision(),
    /** Food-quality tag (V2 experiment): processing level, the AI's one-line reason, added sugar for a portion of 1. */
    processing: processingLevelEnum(),
    processingReason: text(),
    addedSugarG: doublePrecision(),
    /** Key of the photo in the storage bucket: meals/<userId>/<mealId>.jpg */
    imageKey: text(),
    /** The saved meal (status `saved`) this meal was logged from. */
    savedMealId: uuid().references((): AnyPgColumn => meals.id, { onDelete: 'set null' }),
    /** More photos of the same meal (steer the AI): meals/<userId>/<mealId>-2.jpg, -3.jpg. */
    extraImageKeys: text().array(),
    /** The one tap-to-answer question and its options, when the analysis asked one. */
    followUp: jsonb().$type<FollowUpState>(),
    /** The app asked for chain meals to be matched (v2.5, WHAT-TO-ORDER.md §5): the analysis looks dishes up in our chain table. */
    chainMatch: boolean().notNull().default(false),
    /** Start of the running analysis. An old value means the server stopped mid-way: retry. */
    analysisStartedAt: timestamp({ withTimezone: true }),
    analysisAttempts: integer().notNull().default(0),
    /** Why the analysis failed, or why the photo is not food. */
    error: text(),
    loggedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [index('meals_user_id_logged_at_idx').on(t.userId, t.loggedAt)],
);

/**
 * Repeat meals (v2.1): a saved meal suggested on chosen weekdays at a usual time. It is only a
 * suggestion — nothing is logged until the person taps "Log it".
 */
export const mealRepeats = pgTable(
  'meal_repeats',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    savedMealId: uuid()
      .notNull()
      .references(() => meals.id, { onDelete: 'cascade' }),
    /** 0 = Sunday … 6 = Saturday. */
    weekdays: smallint().array().notNull(),
    /** Usual local time, "HH:MM". */
    time: text().notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex('meal_repeats_saved_meal_id_idx').on(t.savedMealId), index('meal_repeats_user_id_idx').on(t.userId)],
);
export type MealRepeatRow = typeof mealRepeats.$inferSelect;

/** The answer to a planned meal on one local day: logged (with the copy) or skipped. */
export const mealRepeatResponses = pgTable(
  'meal_repeat_responses',
  {
    id: uuid().primaryKey().defaultRandom(),
    repeatId: uuid()
      .notNull()
      .references(() => mealRepeats.id, { onDelete: 'cascade' }),
    date: date({ mode: 'string' }).notNull(),
    response: repeatResponseEnum().notNull(),
    /** The meal logged from it (cleared if that meal is deleted, which makes it planned again). */
    mealId: uuid().references(() => meals.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (t) => [uniqueIndex('meal_repeat_responses_repeat_id_date_idx').on(t.repeatId, t.date)],
);

/**
 * Premium subscriptions (V2, only when payments are on), one row per user. Kept up to date by
 * RevenueCat's webhook and by a sync right after a purchase; the store is the source of truth.
 */
export const subscriptions = pgTable('subscriptions', {
  userId: text()
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  active: boolean().notNull().default(false),
  /** End of the paid (or trial) period; null = no end (lifetime). */
  expiresAt: timestamp({ withTimezone: true }),
  willRenew: boolean().notNull().default(false),
  productId: text(),
  store: text(),
  /** The newest webhook event applied (events can arrive twice or out of order). */
  lastEventId: text(),
  lastEventAt: timestamp({ withTimezone: true }),
  ...timestamps,
});
export type SubscriptionRow = typeof subscriptions.$inferSelect;

/** Weigh-ins: one per local day (logging again that day replaces it). */
export const weightLogs = pgTable(
  'weight_logs',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date({ mode: 'string' }).notNull(),
    weightKg: doublePrecision().notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex('weight_logs_user_date_idx').on(t.userId, t.date)],
);
export type WeightLogRow = typeof weightLogs.$inferSelect;

/** Body measurements (v2.2), in cm: one entry a day (saving again that day replaces it). */
export const bodyMeasurements = pgTable(
  'body_measurements',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date({ mode: 'string' }).notNull(),
    waistCm: doublePrecision(),
    hipsCm: doublePrecision(),
    chestCm: doublePrecision(),
    armCm: doublePrecision(),
    thighCm: doublePrecision(),
    neckCm: doublePrecision(),
    ...timestamps,
  },
  (t) => [uniqueIndex('body_measurements_user_date_idx').on(t.userId, t.date)],
);
export type BodyMeasurementRow = typeof bodyMeasurements.$inferSelect;

/**
 * Progress photos (v2.2): front, side or back for a day, in the private bucket at
 * progress/<userId>/<id>.jpg. Only the person sees them (signed links), never the AI.
 */
export const progressPhotos = pgTable(
  'progress_photos',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date({ mode: 'string' }).notNull(),
    pose: photoPoseEnum().notNull(),
    key: text().notNull(),
    width: integer().notNull(),
    height: integer().notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex('progress_photos_user_date_pose_idx').on(t.userId, t.date, t.pose)],
);
export type ProgressPhotoRow = typeof progressPhotos.$inferSelect;

/**
 * The adjusting calorie target (v2.3, Premium): one check-in a week, worked out the first time the
 * app asks that week. The person uses the proposal or keeps their target.
 */
export const targetCheckins = pgTable(
  'target_checkins',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    weekStart: date({ mode: 'string' }).notNull(),
    /** Estimated energy used a day. */
    estimatedKcal: integer(),
    averageIntake: integer(),
    dataDays: integer().notNull(),
    trendPerWeekKg: doublePrecision(),
    previousKcal: integer().notNull(),
    proposedKcal: integer(),
    status: checkinStatusEnum().notNull().default('proposed'),
    reason: checkinReasonEnum().notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex('target_checkins_user_week_idx').on(t.userId, t.weekStart)],
);
export type TargetCheckinRow = typeof targetCheckins.$inferSelect;

/**
 * Plan tomorrow (v2.4): one draft of a day per person and date, built from their own meals. Nothing
 * is logged until they tap Log on the day.
 */
export const dayPlans = pgTable(
  'day_plans',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date({ mode: 'string' }).notNull(),
    /** The day's meals: slot, time, the saved or earlier meal to log, its numbers and status. */
    items: jsonb().$type<DraftItem[]>().notNull(),
    /** Each slot's choices when it was drafted (Swap picks from these). */
    choices: jsonb().$type<DraftSlotChoices[]>().notNull(),
    /** Shuffles so far: the draft is the next-best day each time. */
    shuffle: integer().notNull().default(0),
    /** Even the biggest day of the person's meals is under their minimum. */
    belowFloor: boolean().notNull().default(false),
    ...timestamps,
  },
  (t) => [uniqueIndex('day_plans_user_date_idx').on(t.userId, t.date)],
);
export type DayPlanRow = typeof dayPlans.$inferSelect;

/** Water and other drinks, one row per entry. */
export const waterLogs = pgTable(
  'water_logs',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    amountMl: integer().notNull(),
    loggedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [index('water_logs_user_id_logged_at_idx').on(t.userId, t.loggedAt)],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type MealRow = typeof meals.$inferSelect;

/**
 * USDA FNDDS foods (loaded by server/foods.mjs from data/fndds.json.gz). Nutrients are per 100 g.
 * `id` is the FoodData Central id.
 */
export const foods = pgTable(
  'foods',
  {
    id: integer().primaryKey(),
    code: text().notNull(),
    description: text().notNull(),
    category: text(),
    nutrients: jsonb().$type<NutrientAmounts>().notNull(),
    /** Household measures, e.g. [["1 cup", 246]]. */
    portions: jsonb().$type<[string, number][]>().notNull(),
    version: text().notNull(),
  },
  (t) => [index('foods_description_search_idx').using('gin', sql`to_tsvector('english', ${t.description})`)],
);

/**
 * What 100 g of a food costs as eaten, in US cents (Plan tomorrow's meal costs, BUDGET-PLANS.md): built by
 * `npm run prices:build` into data/food-prices.json and loaded when the server starts (server/food-prices.mjs).
 */
export const foodPrices = pgTable('food_prices', {
  foodId: integer()
    .primaryKey()
    .references(() => foods.id, { onDelete: 'cascade' }),
  centsPer100g: doublePrecision().notNull(),
  /** "bls" (a staple's BLS shelf price) or the USDA Purchase to Plate cycle carried forward, e.g. "2017/2018". */
  basis: text().notNull(),
  /** The file's version: the price month and a hash, e.g. "2026-09.ed21df31". */
  version: text().notNull(),
});

/** The foods in a meal with their weight: from the AI (matched to `foods`) or edited by the user. */
export const mealItems = pgTable(
  'meal_items',
  {
    id: uuid().primaryKey().defaultRandom(),
    mealId: uuid()
      .notNull()
      .references(() => meals.id, { onDelete: 'cascade' }),
    position: integer().notNull(),
    /** What the item is called in the app ("Spaghetti"). */
    name: text().notNull(),
    /** The database food; empty = the AI's own estimate for this item. */
    foodId: integer().references(() => foods.id, { onDelete: 'set null' }),
    /** The packaged product (barcode) the item was logged from; its numbers are the label's. */
    productCode: text(),
    grams: doublePrecision().notNull(),
    /** Nutrients of this item at `grams`. */
    nutrients: jsonb().$type<NutrientAmounts>().notNull(),
    /** The name the AI gave the item at analysis (never edited): what a correction is remembered for. */
    aiName: text(),
    /** The remembered food ("Your usual") the item was taken from. */
    personalFoodId: uuid().references((): AnyPgColumn => personalFoods.id, { onDelete: 'set null' }),
    /** A restaurant menu item logged while FatSecret menus were tried (retired): chain, IDs, serving, how many. */
    restaurant: jsonb().$type<RestaurantRef>(),
    /** An alcoholic drink (v2.4): type, one drink's volume, strength, how many (and a cocktail's shots and mixer). */
    drink: jsonb().$type<DrinkRef>(),
    /** Ordered with What to order (v2.5): the dish, and the chain's citation or the estimate's range when logged. */
    menu: jsonb().$type<MenuRef>(),
    ...timestamps,
  },
  (t) => [index('meal_items_meal_id_idx').on(t.mealId)],
);

/**
 * Personal food memory (v2.1): foods a person chose to remember after correcting them. At
 * analysis, an item whose AI name matches one of `keys` uses this food (and the usual grams when
 * the AI's estimate is close) before the USDA database. Numbers come from the database food, the
 * product, `per100g` (the item's own numbers) or, without a weight, `serving`.
 */
export const personalFoods = pgTable(
  'personal_foods',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** The person's name for it, e.g. "Brown rice". */
    name: text().notNull(),
    /** Match keys (see `foodKey`): the AI names it was corrected from, and its own name. */
    keys: text().array().notNull(),
    foodId: integer().references(() => foods.id, { onDelete: 'set null' }),
    productCode: text(),
    per100g: jsonb().$type<NutrientAmounts>(),
    serving: jsonb().$type<NutrientAmounts>(),
    /** Null for a serving without a weight. */
    usualGrams: doublePrecision(),
    uses: integer().notNull().default(0),
    lastUsedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [index('personal_foods_user_id_idx').on(t.userId)],
);
export type PersonalFoodRow = typeof personalFoods.$inferSelect;

export type FoodRow = typeof foods.$inferSelect;

/**
 * Packaged products looked up by barcode: a cache of Open Food Facts (ODbL: kept in its own table
 * and credited in the app) and USDA Branded Foods. Nutrients are per 100 g. An empty `source`
 * means nobody knew the barcode when it was last looked up.
 */
export const products = pgTable('products', {
  code: text().primaryKey(),
  source: productSourceEnum(),
  name: text(),
  brand: text(),
  servingSize: text(),
  servingGrams: doublePrecision(),
  packageGrams: doublePrecision(),
  nutrients: jsonb().$type<NutrientAmounts>(),
  fetchedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  /** The product's id at the source: the FoodData Central id, or the code at Open Food Facts. */
  sourceId: text(),
  /** After a report, the next lookup from this time fetches it again (at most once a day). */
  recheckAt: timestamp({ withTimezone: true }),
  /** Three people reported it within 30 days: everyone is asked to check the label. */
  flaggedAt: timestamp({ withTimezone: true }),
});
export type ProductRow = typeof products.$inferSelect;

/**
 * "Report a problem" on a barcode product, one per person and product (reporting again updates
 * it). Logged meals never change; open reports are reviewed by hand (see README).
 */
export const productReports = pgTable(
  'product_reports',
  {
    id: uuid().primaryKey().defaultRandom(),
    code: text()
      .notNull()
      .references(() => products.code, { onDelete: 'cascade' }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reason: productReportReasonEnum().notNull(),
    note: text(),
    snapshot: jsonb().$type<ProductReportSnapshot>().notNull(),
    status: productReportStatusEnum().notNull().default('open'),
    ...timestamps,
  },
  (t) => [uniqueIndex('product_reports_user_id_code_idx').on(t.userId, t.code), index('product_reports_code_idx').on(t.code)],
);
export type MealItemRow = typeof mealItems.$inferSelect;

/**
 * What to order (v2.5): items of US restaurant chains, from each chain's own nutrition guide
 * (data/chains/*.csv, built into data/chains.json and loaded by server/chains.mjs). Nutrients are for
 * one `serving` as the chain sells it. Items leave the menu as `retired`, never deleted.
 */
export const chainItems = pgTable(
  'chain_items',
  {
    id: uuid().primaryKey().defaultRandom(),
    /** "chick-fil-a": the chain in URLs. */
    chainSlug: text().notNull(),
    /** "Chick-fil-A": the chain as customers know it. */
    chain: text().notNull(),
    section: text().notNull(),
    name: text().notNull(),
    /** As the guide gives it: "1 burrito", "Medium (21 fl oz)". */
    serving: text().notNull(),
    servingGrams: doublePrecision(),
    kind: chainItemKindEnum().notNull(),
    calories: integer().notNull(),
    nutrients: jsonb().$type<NutrientAmounts>().notNull(),
    /** Empty when the guide leaves it out. */
    transFatG: doublePrecision(),
    /** The chain's own page or PDF with these numbers, and the day a person checked them. */
    sourceUrl: text().notNull(),
    checkedOn: date({ mode: 'string' }).notNull(),
    status: chainItemStatusEnum().notNull().default('live'),
    /** The data/chains.json version that last wrote the row. */
    version: text().notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('chain_items_chain_slug_name_serving_idx').on(t.chainSlug, t.name, t.serving),
    index('chain_items_name_search_idx').using('gin', sql`to_tsvector('english', ${t.name})`),
  ],
);
export type ChainItemRow = typeof chainItems.$inferSelect;

/**
 * What to order (v2.5): the chains in the table, by US sales rank (data/chains/ranking.csv), with the
 * page that cites them on a list. Loaded with the items by server/chains.mjs.
 */
export const chains = pgTable('chains', {
  /** "chick-fil-a". */
  slug: text().primaryKey(),
  name: text().notNull(),
  /** Technomic Top 500 rank: search lists the biggest chains first. */
  rank: integer(),
  /** The chain's own nutrition page or guide (the list's citation); empty when each item has its own page. */
  guideUrl: text(),
  version: text().notNull(),
  ...timestamps,
});
export type ChainRow = typeof chains.$inferSelect;

/**
 * A menu read from photos (v2.5): the confirmed dish lines, then the dishes with their foods and
 * estimates. Never the photos once read; deleted after 30 days (MENU_SCAN_KEEP_DAYS).
 */
export const menuScans = pgTable(
  'menu_scans',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: menuScanStatusEnum().notNull().default('reading'),
    /** The restaurant's name, when the person typed it. */
    restaurant: text(),
    /** The lines the person confirmed (or the AI read from the photos). */
    lines: jsonb().$type<DishLine[]>(),
    /** Photos waiting to be read (menus/<userId>/<scanId>-n.jpg), deleted once read. */
    photoKeys: text().array(),
    /** "fast food", "cafe"…: what the AI took the restaurant to be. */
    restaurantType: text(),
    dishes: jsonb().$type<ScanDish[]>(),
    analysisStartedAt: timestamp({ withTimezone: true }),
    analysisAttempts: integer().notNull().default(0),
    error: text(),
    ...timestamps,
  },
  (t) => [index('menu_scans_user_id_created_at_idx').on(t.userId, t.createdAt)],
);
export type MenuScanRow = typeof menuScans.$inferSelect;

/** "Report a wrong item" on a chain item, one per person and item; reviewed by hand (data/chains/README.md). */
export const chainItemReports = pgTable(
  'chain_item_reports',
  {
    id: uuid().primaryKey().defaultRandom(),
    chainItemId: uuid()
      .notNull()
      .references(() => chainItems.id, { onDelete: 'cascade' }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reason: chainItemReportReasonEnum().notNull(),
    note: text(),
    /** What the person saw: the numbers, the source and when it was checked. */
    snapshot: jsonb().$type<{ calories: number; nutrients: NutrientAmounts; sourceUrl: string; checkedOn: string }>().notNull(),
    status: chainItemReportStatusEnum().notNull().default('open'),
    ...timestamps,
  },
  (t) => [uniqueIndex('chain_item_reports_user_id_item_idx').on(t.userId, t.chainItemId), index('chain_item_reports_item_idx').on(t.chainItemId)],
);

/**
 * GLP-1 mode (v2.2): one current medicine (`ended_on` empty) and the ones before it, so doses stay
 * with the medicine they were for. `users.glp1` stays the on/off switch and mirrors the current one.
 * The supply columns are Pens & vials: counts the person entered, replayed with the doses logged
 * since `count_started_at` (never an amount of medicine).
 */
export const glp1Medications = pgTable(
  'glp1_medications',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    medication: glp1MedicationEnum().notNull(),
    /** Other only: the name as written on the prescription label. */
    name: text(),
    form: medicineFormEnum().notNull(),
    schedule: glp1ScheduleEnum().notNull(),
    /** 0 = Sunday … 6 = Saturday; weekly medicines only. */
    doseWeekday: smallint(),
    startedOn: date({ mode: 'string' }).notNull(),
    /** Empty = the current medicine. */
    endedOn: date({ mode: 'string' }),

    // Pens & vials (empty until the person sets it up).
    dosesPerContainer: smallint(),
    countStartedAt: timestamp({ withTimezone: true }),
    dosesLeftAtCount: smallint(),
    unopenedAtCount: smallint(),
    /** When the one in use at `count_started_at` was opened. */
    openedOn: date({ mode: 'string' }),
    /** "Use within … days of opening", from the label; empty = no use-by date. */
    useWithinDays: smallint(),
    lowSupplyAt: smallint().notNull().default(2),
    remindUseBy: boolean().notNull().default(true),
    remindLow: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [
    index('glp1_medications_user_id_idx').on(t.userId),
    uniqueIndex('glp1_medications_current_idx').on(t.userId).where(sql`${t.endedOn} is null`),
  ],
);
export type Glp1MedicationRow = typeof glp1Medications.$inferSelect;

/** GLP-1 mode: doses as the user logged them (their own label, never a suggestion). */
export const doseLogs = pgTable(
  'dose_logs',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    takenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    doseLabel: text(),
    site: injectionSiteEnum(),
    /** Left or right (v2.2); empty for older doses. */
    side: bodySideEnum(),
    /** The medicine it was taken for (v2.2). */
    medicationId: uuid().references(() => glp1Medications.id, { onDelete: 'set null' }),
    note: text(),
    ...timestamps,
  },
  (t) => [index('dose_logs_user_id_taken_at_idx').on(t.userId, t.takenAt)],
);

/** GLP-1 mode: how the user felt (side effects), with a severity from 1 (mild) to 3 (severe). */
export const symptomLogs = pgTable(
  'symptom_logs',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    loggedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    symptoms: text().array().$type<Symptom[]>().notNull(),
    severity: smallint().notNull(),
    note: text(),
    ...timestamps,
  },
  (t) => [index('symptom_logs_user_id_logged_at_idx').on(t.userId, t.loggedAt)],
);

export type DoseLogRow = typeof doseLogs.$inferSelect;
export type SymptomLogRow = typeof symptomLogs.$inferSelect;
export type WaterLogRow = typeof waterLogs.$inferSelect;

/** The user's supplements. Removing one archives it, so days it was taken keep their numbers. */
export const supplements = pgTable(
  'supplements',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    /** Per dose, e.g. { vitaminD: 25 }. Empty when it has no tracked nutrients. */
    nutrients: jsonb().$type<NutrientAmounts>().notNull(),
    schedule: supplementScheduleEnum().notNull().default('daily'),
    archivedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [index('supplements_user_id_idx').on(t.userId)],
);

/** "Taken" ticks: one per supplement and local day, with the dose as it was that day. */
export const supplementLogs = pgTable(
  'supplement_logs',
  {
    id: uuid().primaryKey().defaultRandom(),
    supplementId: uuid()
      .notNull()
      .references(() => supplements.id, { onDelete: 'cascade' }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date({ mode: 'string' }).notNull(),
    nutrients: jsonb().$type<NutrientAmounts>().notNull(),
    takenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('supplement_logs_supplement_date_idx').on(t.supplementId, t.date),
    index('supplement_logs_user_id_date_idx').on(t.userId, t.date),
  ],
);

export type SupplementRow = typeof supplements.$inferSelect;

/**
 * The character's days (CHARACTER.md, shelved 28 October 2026 for Flamie): what each local day earned while it was in
 * the app. Nothing reads or writes it now; it stays (no migration drops it) so the character could come back.
 */
export const characterDays = pgTable(
  'character_days',
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date({ mode: 'string' }).notNull(),
    /** At least one logged meal (the streak's own rule). */
    showedUp: boolean().notNull().default(false),
    protein: boolean().notNull().default(false),
    water: boolean().notNull().default(false),
    fiber: boolean().notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.userId, t.date] })],
);
