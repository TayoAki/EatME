import { and, count, eq, gte, inArray, lt, ne, type SQL } from 'drizzle-orm';

import { db } from '@/db';
import { meals, menuScans, subscriptions, users, type SubscriptionRow, type User } from '@/db/schema';
import { PREMIUM_ENTITLEMENT, type BillingStatus } from '@/shared/billing';

import { dayBounds } from './day';
import { HttpError } from './http';
import { describeError } from './log';
import { localDate } from './streak';

/**
 * Payments (V2) stay off until PAYMENTS_ENABLED=true and RevenueCat's webhook secret are set.
 * Off, everything is free with the fair-use limit of 50 AI scans a day. On, free accounts get
 * FREE_SCANS_PER_DAY AI scans (photos, labels, descriptions) a day; barcodes, food search, goals,
 * water and weight stay free for everyone.
 */
export const paymentsEnabled = () => process.env.PAYMENTS_ENABLED === 'true' && !!process.env.REVENUECAT_WEBHOOK_SECRET;

export function freeScansPerDay() {
  const n = Number(process.env.FREE_SCANS_PER_DAY ?? 3);
  return Number.isInteger(n) && n >= 0 ? n : 3;
}

/**
 * Hard paywall (PLAN.md → Premium): an account whose onboarding is saved from an app that shows the paywall needs
 * Weight Class Premium to use the app. On whenever payments are on, unless HARD_PAYWALL=false. Switching it off
 * also puts the accounts it applied to on the free plan, so it doubles as the way back.
 */
export const hardPaywallEnabled = () => paymentsEnabled() && process.env.HARD_PAYWALL !== 'false';

/** Whether this account needs Premium to use the app at all (its flag, while the hard paywall is on). */
export const subscriptionRequired = (user: Pick<User, 'subscriptionRequired'>) =>
  user.subscriptionRequired && hardPaywallEnabled();

/** Meals that cost an AI call. */
export const ANALYZED_SOURCES = ['photo', 'label', 'text'] as const;

export const isActive = (row: SubscriptionRow | null | undefined) =>
  !!row?.active && (!row.expiresAt || row.expiresAt.getTime() > Date.now());

export async function subscriptionOf(userId: string) {
  return (await db.query.subscriptions.findFirst({ where: eq(subscriptions.userId, userId) })) ?? null;
}

/** Premium features are open to everyone while payments are off. */
export async function hasPremiumAccess(userId: string) {
  return !paymentsEnabled() || isActive(await subscriptionOf(userId));
}

/** Throws the 402 the app answers with the Premium screen (`code: premium_required`). */
export async function requirePremium(userId: string, feature: string) {
  if (!(await hasPremiumAccess(userId))) throw new HttpError(402, `${feature} is part of Weight Class Premium.`, 'premium_required');
}

/** AI scans since `start` (until `end`): meals the AI analyzed and menus it read (a failed menu isn't counted). */
async function scansBetween(userId: string, start: Date | SQL, end?: SQL) {
  const [[{ mealScans }], [{ menus }]] = await Promise.all([
    db
      .select({ mealScans: count() })
      .from(meals)
      .where(and(eq(meals.userId, userId), inArray(meals.source, ANALYZED_SOURCES), gte(meals.createdAt, start), ...(end ? [lt(meals.createdAt, end)] : []))),
    db
      .select({ menus: count() })
      .from(menuScans)
      .where(and(eq(menuScans.userId, userId), ne(menuScans.status, 'failed'), gte(menuScans.createdAt, start), ...(end ? [lt(menuScans.createdAt, end)] : []))),
  ]);
  return mealScans + menus;
}

/** AI scans (meal photos, labels, descriptions, menus) made today in the user's time zone. */
export async function scansToday(userId: string, timeZone: string) {
  const { start, end } = dayBounds(localDate(new Date(), timeZone), timeZone);
  return scansBetween(userId, start, end);
}

/** AI scans per rolling 24 hours, for everyone: keeps the AI bill predictable. */
export const DAILY_SCAN_LIMIT = 50;


/**
 * AI scans (photos, labels, descriptions, menus; copies, barcodes and database foods are free): 50 in
 * 24 hours for everyone; with payments on, free-plan accounts get a few a day and accounts behind the
 * hard paywall none (402 → the app offers Premium).
 */
export async function checkAiLimit(user: Pick<User, 'id' | 'timezone' | 'subscriptionRequired'>) {
  if ((await scansBetween(user.id, new Date(Date.now() - 24 * 60 * 60 * 1000))) >= DAILY_SCAN_LIMIT) {
    throw new HttpError(429, `You can log up to ${DAILY_SCAN_LIMIT} meals with AI a day. Please try again tomorrow.`);
  }
  if (!paymentsEnabled() || isActive(await subscriptionOf(user.id))) return;
  if (subscriptionRequired(user)) {
    // A purchase made a moment ago can be ahead of the webhook: ask RevenueCat once before saying no.
    const synced = await syncFromRevenueCat(user.id).catch(() => false);
    if (synced && isActive(await subscriptionOf(user.id))) return;
    throw new HttpError(402, 'AI scans are part of Weight Class Premium.', 'premium_required');
  }
  const free = freeScansPerDay();
  if ((await scansToday(user.id, user.timezone)) >= free) {
    throw new HttpError(
      402,
      `You've used your ${free} free AI scans for today. Barcodes, food search and your goals stay free — or go Premium for unlimited scans.`,
    );
  }
}

export async function billingStatus(
  user: Pick<User, 'id' | 'timezone' | 'whatToOrderTry' | 'subscriptionRequired'>,
): Promise<BillingStatus> {
  const [row, today] = await Promise.all([subscriptionOf(user.id), scansToday(user.id, user.timezone)]);
  const premium = isActive(row);
  const required = subscriptionRequired(user);
  const free = required ? 0 : freeScansPerDay();
  return {
    enabled: paymentsEnabled(),
    subscriptionRequired: required,
    premium,
    expiresAt: premium && row?.expiresAt ? row.expiresAt.toISOString() : null,
    willRenew: premium && !!row?.willRenew,
    store: premium ? (row?.store ?? null) : null,
    freeScansPerDay: free,
    scansToday: today,
    scansLeft: premium ? null : Math.max(0, free - today),
    whatToOrderTry: user.whatToOrderTry,
  };
}

async function saveSubscription(userId: string, values: Partial<typeof subscriptions.$inferInsert>) {
  await db
    .insert(subscriptions)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: subscriptions.userId, set: values });
}

// ─── RevenueCat webhook ────────────────────────────────────────────────────────

export type RevenueCatEvent = {
  id: string;
  type: string;
  app_user_id?: string | null;
  original_app_user_id?: string | null;
  aliases?: string[] | null;
  entitlement_ids?: string[] | null;
  entitlement_id?: string | null;
  product_id?: string | null;
  expiration_at_ms?: number | null;
  event_timestamp_ms: number;
  store?: string | null;
  transferred_from?: string[] | null;
  transferred_to?: string[] | null;
};

/** The first of the event's ids that is an EatME account (the app logs in with the user id). */
async function eventUser(ids: (string | null | undefined)[]) {
  const candidates = [...new Set(ids.filter((id): id is string => !!id && !id.startsWith('$RCAnonymousID')))];
  if (candidates.length === 0) return null;
  const rows = await db.select({ id: users.id }).from(users).where(inArray(users.id, candidates));
  return candidates.find((id) => rows.some((r) => r.id === id)) ?? null;
}

const GRANTING = ['INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'NON_RENEWING_PURCHASE', 'SUBSCRIPTION_EXTENDED', 'TEMPORARY_ENTITLEMENT_GRANT'];

/** Applies one webhook event. Returns what happened (for logs and tests). */
export async function applyWebhookEvent(event: RevenueCatEvent) {
  if (event.type === 'TEST') return 'test';

  if (event.type === 'TRANSFER') {
    for (const id of event.transferred_from ?? []) {
      const from = await eventUser([id]);
      if (from) await saveSubscription(from, { active: false, willRenew: false, lastEventId: event.id, lastEventAt: new Date(event.event_timestamp_ms) });
    }
    for (const id of event.transferred_to ?? []) {
      const to = await eventUser([id]);
      if (to) await syncFromRevenueCat(to).catch((error: unknown) => console.error(`[billing] sync after transfer failed: ${describeError(error)}`));
    }
    return 'transferred';
  }

  const entitlements = event.entitlement_ids ?? (event.entitlement_id ? [event.entitlement_id] : []);
  if (!entitlements.includes(PREMIUM_ENTITLEMENT)) return 'ignored';
  const userId = await eventUser([event.app_user_id, event.original_app_user_id, ...(event.aliases ?? [])]);
  if (!userId) return 'unknown-user';

  const current = await subscriptionOf(userId);
  if (current?.lastEventId === event.id) return 'duplicate';
  if (current?.lastEventAt && event.event_timestamp_ms < current.lastEventAt.getTime()) return 'stale';

  const base = {
    lastEventId: event.id,
    lastEventAt: new Date(event.event_timestamp_ms),
    expiresAt: event.expiration_at_ms ? new Date(event.expiration_at_ms) : null,
    productId: event.product_id ?? current?.productId ?? null,
    store: event.store ?? current?.store ?? null,
  };
  if (GRANTING.includes(event.type)) {
    await saveSubscription(userId, { ...base, active: true, willRenew: event.type !== 'NON_RENEWING_PURCHASE' });
  } else if (event.type === 'CANCELLATION' || event.type === 'BILLING_ISSUE') {
    // Paid time stays until it runs out (refunds come with an end in the past).
    await saveSubscription(userId, { ...base, active: current?.active ?? true, willRenew: false });
  } else if (event.type === 'EXPIRATION') {
    await saveSubscription(userId, { ...base, active: false, willRenew: false });
  } else {
    return 'ignored';
  }
  return 'applied';
}

// ─── RevenueCat REST (right after a purchase or restore; needs REVENUECAT_SECRET_KEY) ──

type RevenueCatSubscriber = {
  subscriber?: {
    entitlements?: Record<string, { expires_date?: string | null; product_identifier?: string | null }>;
    subscriptions?: Record<string, { store?: string; unsubscribe_detected_at?: string | null; billing_issues_detected_at?: string | null }>;
  };
};

/** Reads the user's entitlement from RevenueCat and saves it. Returns false when not configured. */
export async function syncFromRevenueCat(userId: string) {
  const key = process.env.REVENUECAT_SECRET_KEY;
  if (!key) return false;
  const base = process.env.REVENUECAT_API_BASE_URL ?? 'https://api.revenuecat.com';
  const res = await fetch(`${base}/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`RevenueCat answered ${res.status}`);
  const { subscriber } = (await res.json()) as RevenueCatSubscriber;
  const entitlement = subscriber?.entitlements?.[PREMIUM_ENTITLEMENT];
  const expiresAt = entitlement?.expires_date ? new Date(entitlement.expires_date) : null;
  const active = !!entitlement && (!expiresAt || expiresAt.getTime() > Date.now());
  const product = entitlement?.product_identifier ? subscriber?.subscriptions?.[entitlement.product_identifier] : undefined;
  await saveSubscription(userId, {
    active,
    expiresAt,
    productId: entitlement?.product_identifier ?? null,
    store: product?.store ?? null,
    willRenew: active && !product?.unsubscribe_detected_at && !product?.billing_issues_detected_at,
  });
  return true;
}
