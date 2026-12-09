import * as Sentry from '@sentry/react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  BellRing,
  CalendarDays,
  Camera,
  ChartLine,
  CreditCard,
  Crown,
  Droplet,
  Images,
  LockOpen,
  ScanBarcode,
  Utensils,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Rise } from '@/components/ui/motion';
import { Screen } from '@/components/ui/screen';
import { colors } from '@/constants/colors';
import { authClient, useSession } from '@/lib/auth-client';
import {
  billingSupported,
  buyPackage,
  packagePrice,
  premiumOptions,
  restorePurchases,
  STORE_NAME,
  trialPeriod,
  trialText,
  type PremiumOption,
} from '@/lib/billing';
import { cn } from '@/lib/cn';
import { confirm, notify } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { links, openLink } from '@/lib/links';
import { storePremiumKey, usePaywallStore } from '@/lib/paywall';
import { premiumOptionsKey } from '@/lib/premium-offer';
import { useDeleteAccount, useFeatures, useSyncBilling } from '@/lib/queries';
import { startTrialReminder, type TrialStarted } from '@/lib/trial-reminder';
import { trialEnd, trialReminderAt } from '@/shared/billing';

/**
 * `offer`: the optional Premium offer after sign-up for free-plan accounts (only with a free trial; "Not now" is always
 * one tap away). `required`: the hard paywall (PLAN.md → Premium), the only screen an account that needs Premium sees
 * until it has it: every plan, with or without a trial, and no way into the app without one, but Restore purchases,
 * Sign out and Delete account (Apple 5.1.1(v)) are always on screen.
 */
export type PaywallMode = 'offer' | 'required';

type Step = 'benefits' | 'plans' | 'started';

/** "December 12". */
const longDay = (date: Date) => date.toLocaleDateString([], { month: 'long', day: 'numeric' });

/** In development only: the routes' `?preview=1` shows the paywall with sample prices (the web has no store). */
const sample = (identifier: string, packageType: string, priceString: string) =>
  ({
    identifier,
    packageType,
    product: {
      identifier: `com.tayoaki.eatme.premium.${packageType.toLowerCase()}`,
      priceString,
      introPrice: { price: 0, periodNumberOfUnits: 1, periodUnit: 'MONTH' },
    },
  }) as unknown as PurchasesPackage;
const PREVIEW_OPTIONS: PremiumOption[] = __DEV__
  ? [
      { pkg: sample('$rc_annual', 'ANNUAL', '$39.99'), trial: 'Free for 1 month' },
      { pkg: sample('$rc_monthly', 'MONTHLY', '$7.99'), trial: 'Free for 1 month' },
    ]
  : [];

/** The bell on the trial step: it rings every few seconds (still with Reduce Motion). */
function RingingBell({ size = 30 }: { size?: number }) {
  const reduceMotion = useReducedMotion();
  const angle = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    angle.value = withDelay(
      400,
      withRepeat(
        withSequence(
          withTiming(-16, { duration: 90 }),
          withTiming(14, { duration: 160 }),
          withTiming(-10, { duration: 140 }),
          withTiming(6, { duration: 120 }),
          withTiming(0, { duration: 100 }),
          withDelay(2200, withTiming(0, { duration: 0 })),
        ),
        -1,
      ),
    );
    return () => cancelAnimation(angle);
  }, [reduceMotion, angle]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));
  return (
    <Animated.View entering={ZoomIn.springify().damping(11).stiffness(200)}>
      <View className="h-20 w-20 items-center justify-center rounded-full bg-surface">
        <Animated.View style={style}>
          <BellRing size={size} color={colors.ink} strokeWidth={1.8} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

function CrownBadge() {
  return (
    <Animated.View entering={ZoomIn.springify().damping(11).stiffness(200)} style={{ alignSelf: 'flex-start' }}>
      <View className="h-14 w-14 items-center justify-center rounded-full bg-ink">
        <Crown size={26} color={colors.canvas} strokeWidth={1.8} />
      </View>
    </Animated.View>
  );
}

function Benefit({ icon: Icon, title, text, index }: { icon: LucideIcon; title: string; text: string; index: number }) {
  return (
    <Rise index={index} after={200}>
      <View className="flex-row gap-4 rounded-2xl bg-surface px-4 py-3.5">
        <Icon size={22} color={colors.ink} strokeWidth={1.7} style={{ marginTop: 1 }} />
        <View className="flex-1">
          <Text className="text-[16px] font-semibold text-ink">{title}</Text>
          <Text className="mt-0.5 text-[14px] leading-5 text-muted">{text}</Text>
        </View>
      </View>
    </Rise>
  );
}

function TimelineRow({
  icon: Icon,
  when,
  children,
  last = false,
  index,
}: {
  icon: LucideIcon;
  when: string;
  children: ReactNode;
  last?: boolean;
  index: number;
}) {
  return (
    <Rise index={index} after={250}>
      <View className="flex-row gap-4">
        <View className="items-center">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-ink">
            <Icon size={18} color={colors.canvas} strokeWidth={2} />
          </View>
          {last ? null : <View className="w-0.5 flex-1 bg-line" style={{ minHeight: 18 }} />}
        </View>
        <View className={cn('flex-1 pt-1', !last && 'pb-5')}>
          <Text className="text-[16px] font-semibold text-ink">{when}</Text>
          <Text className="mt-0.5 text-[15px] leading-[21px] text-muted">{children}</Text>
        </View>
      </View>
    </Rise>
  );
}

/** A small underlined action in the paywall's footer rows. */
function FooterLink({ label, onPress, link = false }: { label: string; onPress: () => void; link?: boolean }) {
  return (
    <Text accessibilityRole={link ? 'link' : 'button'} className="text-[13px] text-muted underline" onPress={onPress}>
      {label}
    </Text>
  );
}

export function PremiumPaywall({ mode, preview = false }: { mode: PaywallMode; preview?: boolean }) {
  const required = mode === 'required';
  const { userId } = useSession();
  const previewing = __DEV__ && preview;
  const features = useFeatures().data;
  const sync = useSyncBilling();
  const deleteAccount = useDeleteAccount();
  const queryClient = useQueryClient();
  const setWelcome = usePaywallStore((s) => s.setWelcome);
  const options = useQuery({
    queryKey: premiumOptionsKey(userId),
    queryFn: () => premiumOptions(userId),
    enabled: billingSupported && !!userId && !previewing,
    staleTime: 10 * 60_000,
  });
  const all = previewing ? PREVIEW_OPTIONS : (options.data ?? []);
  // The optional offer exists only with a free trial; the hard paywall shows every plan, with or without one.
  const list = required ? all : all.filter((option) => option.trial);
  const [step, setStep] = useState<Step>('benefits');
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [started, setStarted] = useState<TrialStarted | null>(null);
  const chosen = list.find((option) => option.pkg.identifier === selected) ?? list[0];
  const hasTrial = !!chosen?.trial;

  const period = chosen ? trialPeriod(chosen.pkg) : null;
  const endsAt = hasTrial && period ? trialEnd(new Date(), period) : null;
  const remindAt = endsAt ? trialReminderAt(endsAt) : null;
  const price = chosen ? packagePrice(chosen.pkg) : '';
  const trialLength = chosen?.trial?.replace(/^Free for /, '') ?? '';

  useEffect(() => {
    if (required && !previewing) Sentry.logger.info('Paywall shown');
  }, [required, previewing]);

  const close = (reason: 'not_now' | 'started' | 'restored') => {
    if (reason === 'not_now') Sentry.logger.info('Premium offer: not now', { step });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  /** "Start logging": behind the hard paywall the root layout opens the app as soon as the paywall lets go. */
  const finish = () => {
    if (required) setWelcome(false);
    else close('started');
  };

  /** The store says Premium is active: the app opens on that even while the server's copy is a step behind. */
  const unlock = async () => {
    if (userId) queryClient.setQueryData(storePremiumKey(userId), true);
    await sync.mutateAsync().catch(() => undefined);
  };

  const buy = async () => {
    if (!chosen) return;
    if (previewing || !userId) {
      notify('Preview', 'Purchases only work in the Weight Class app for iPhone and Android.');
      return;
    }
    setBusy('buy');
    try {
      if (await buyPackage(userId, chosen.pkg)) {
        // Keep the paywall up for "You're Premium" (the trial's end date and reminder) before the app opens.
        if (required) setWelcome(true);
        await unlock();
        haptics.success();
        Sentry.logger.info(required ? 'Paywall: subscribed' : 'Premium offer: trial started', {
          package: chosen.pkg.packageType,
          trial: hasTrial,
        });
        setStarted(await startTrialReminder(userId, chosen.pkg));
        setStep('started');
      }
    } catch (error) {
      notify("We couldn't complete the purchase", error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    if (previewing || !userId || busy !== null) return;
    setBusy('restore');
    try {
      const found = await restorePurchases(userId);
      if (found) {
        haptics.success();
        await unlock();
        if (!required) close('restored');
      } else {
        await sync.mutateAsync().catch(() => undefined);
        notify('Nothing to restore', `No Weight Class Premium subscription was found for this ${STORE_NAME} account.`);
      }
    } catch (error) {
      notify("We couldn't restore purchases", error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const signOut = () => {
    if (previewing) return;
    void authClient.signOut().catch(() => undefined);
  };

  const removeAccount = async () => {
    if (previewing) return;
    const confirmed = await confirm({
      title: 'Delete your account?',
      message: 'This permanently deletes your account, your plan, every logged meal and your photos. This cannot be undone.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!confirmed) return;
    deleteAccount.mutate(undefined, {
      onSuccess: signOut,
      onError: (error) => notify("We couldn't delete your account", error.message),
    });
  };

  /** Behind the hard paywall the way out is never hidden: restore, sign out or delete the account. */
  const accountLinks = required ? (
    <>
      <FooterLink label={deleteAccount.isPending ? 'Deleting…' : 'Delete account'} onPress={() => void removeAccount()} />
      <FooterLink label="Sign out" onPress={signOut} />
    </>
  ) : null;
  const restoreLink = <FooterLink label={busy === 'restore' ? 'Restoring…' : 'Restore purchases'} onPress={() => void restore()} />;

  const loading = !previewing && options.isPending && billingSupported;

  return (
    <Screen>
      <View className="h-14 flex-row items-center justify-between px-5">
        {step === 'plans' ? (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setStep('benefits')}>
            <Text className="text-[15px] font-medium text-muted">Back</Text>
          </Pressable>
        ) : (
          <View />
        )}
        {required || step === 'started' ? (
          <View className="h-10 w-10" />
        ) : (
          <IconButton accessibilityLabel="Not now" icon={<X size={20} color={colors.ink} />} onPress={() => close('not_now')} />
        )}
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.ink} />
        </View>
      ) : !chosen && step !== 'started' ? (
        required ? (
          <View className="flex-1 justify-center gap-4 px-6">
            <Text className="text-center text-[16px] leading-[22px] text-muted">
              {billingSupported
                ? "Weight Class Premium isn't available in your store right now. Please try again in a moment."
                : 'Weight Class Premium is sold in the Weight Class app for iPhone. Open Weight Class there to continue.'}
            </Text>
            {billingSupported ? (
              <Button title="Try again" loading={options.isFetching} onPress={() => void options.refetch()} />
            ) : null}
            <View className="mt-2 flex-row flex-wrap items-center justify-center gap-x-4 gap-y-2">
              {billingSupported ? restoreLink : null}
              {accountLinks}
            </View>
          </View>
        ) : (
          <View className="flex-1 justify-center gap-4 px-6">
            <Text className="text-center text-[16px] leading-[22px] text-muted">
              Premium isn&apos;t available in your store right now. You can find it later in Profile.
            </Text>
            <Button title="Continue" onPress={() => close('not_now')} />
          </View>
        )
      ) : step === 'benefits' ? (
        <View key="benefits" className="flex-1">
          <ScrollView className="flex-1" contentContainerClassName="gap-3 px-6 pb-6" showsVerticalScrollIndicator={false}>
            <CrownBadge />
            <Rise index={0} after={100}>
              <Text accessibilityRole="header" className="mt-2 text-[30px] font-bold leading-[36px] tracking-tight text-ink">
                {required ? 'Your plan is ready' : 'Get more out of your plan'}
              </Text>
              <Text className="mb-2 mt-2 text-[16px] leading-[22px] text-muted">
                {required
                  ? 'Weight Class Premium unlocks all of Weight Class:'
                  : 'Your plan, barcodes, food search, water, weight and GLP-1 mode stay free. Weight Class Premium adds:'}
              </Text>
            </Rise>
            <Benefit
              index={1}
              icon={Camera}
              title={required ? 'AI scans' : 'Unlimited AI scans'}
              text={
                required
                  ? 'Snap a meal, describe it or photograph a label for an estimate of its calories and macros (fair use: 50 a day).'
                  : `Photos, labels and descriptions, as many as you need (fair use: 50 a day). Free: ${features?.freeScansPerDay ?? 3} a day.`
              }
            />
            {required ? (
              <Benefit
                index={2}
                icon={ScanBarcode}
                title="Barcodes and food search"
                text="Including restaurant chains' own published numbers for their dishes."
              />
            ) : null}
            {features?.whatToOrder ? (
              <Benefit
                index={3}
                icon={Utensils}
                title="What to order"
                text="Which dishes at big restaurant chains fit what's left of your day."
              />
            ) : null}
            <Benefit
              index={4}
              icon={CalendarDays}
              title="Plan tomorrow"
              text="A draft of tomorrow from your own meals, with about what the groceries cost."
            />
            <Benefit
              index={5}
              icon={ChartLine}
              title="Weekly check-in"
              text="A calorie target suggested from your weight trend. You decide whether to use it."
            />
            {features?.multiPhoto ? (
              <Benefit index={6} icon={Images} title="Up to 3 photos of one meal" text="For a closer estimate of a big plate." />
            ) : null}
            {required ? (
              <Benefit index={7} icon={Droplet} title="Water, weight and GLP-1 mode" text="Your goals, streak and progress in one place." />
            ) : null}
          </ScrollView>
          <View className="gap-1 px-6 pt-3">
            <Button title="Continue" onPress={() => setStep('plans')} />
            {required ? (
              <View className="mt-2 flex-row flex-wrap items-center justify-center gap-x-4 gap-y-2">
                {restoreLink}
                {accountLinks}
              </View>
            ) : (
              <Button title="Not now" variant="ghost" onPress={() => close('not_now')} />
            )}
          </View>
        </View>
      ) : step === 'plans' && chosen ? (
        <ScrollView key="plans" className="flex-1" contentContainerClassName="px-6 pb-8" showsVerticalScrollIndicator={false}>
          {hasTrial ? (
            <>
              <View className="items-center">
                <RingingBell />
                <Rise index={0} after={100}>
                  <Text
                    accessibilityRole="header"
                    className="mt-4 text-center text-[28px] font-bold leading-[34px] tracking-tight text-ink">
                    We&apos;ll remind you before your trial ends
                  </Text>
                </Rise>
              </View>

              <View className="mt-7">
                <TimelineRow index={1} icon={LockOpen} when="Today">
                  Premium unlocks, free for {trialLength}.
                </TimelineRow>
                {remindAt ? (
                  <TimelineRow index={2} icon={BellRing} when={longDay(remindAt)}>
                    A reminder that your trial ends in 2 days.
                  </TimelineRow>
                ) : null}
                <TimelineRow index={3} icon={CreditCard} when={endsAt ? longDay(endsAt) : 'When the trial ends'} last>
                  {price} starts, unless you cancel before then.
                </TimelineRow>
              </View>
            </>
          ) : (
            <View className="gap-3">
              <CrownBadge />
              <Rise index={0} after={100}>
                <Text accessibilityRole="header" className="mt-2 text-[28px] font-bold leading-[34px] tracking-tight text-ink">
                  Choose your plan
                </Text>
              </Rise>
            </View>
          )}

          <Rise index={4} after={250} style={{ marginTop: 20, gap: 8 }}>
            {list.map((option) => {
              const active = option.pkg.identifier === chosen.pkg.identifier;
              return (
                <Pressable
                  key={option.pkg.identifier}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    haptics.selection();
                    setSelected(option.pkg.identifier);
                  }}
                  className={cn('rounded-2xl border-2 px-4 py-3.5', active ? 'border-ink bg-surface' : 'border-line')}>
                  {/* The billed price is the biggest price on screen (Apple 3.1.2). */}
                  <Text className="text-[22px] font-bold tracking-tight text-ink">{packagePrice(option.pkg)}</Text>
                  {option.trial ? (
                    <Text className="mt-0.5 text-[14px] text-muted">
                      {trialText(option.pkg)}, then {packagePrice(option.pkg)}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </Rise>

          <Rise index={5} after={250} style={{ marginTop: 16, gap: 4 }}>
            <Button
              title={hasTrial ? 'Start free trial' : 'Subscribe'}
              loading={busy === 'buy'}
              disabled={busy !== null}
              onPress={() => void buy()}
            />
            {required ? null : (
              <Button title="Not now" variant="ghost" disabled={busy !== null} onPress={() => close('not_now')} />
            )}
            <Text className="mt-1 text-[12px] leading-4 text-muted">
              {hasTrial
                ? `${chosen.trial}, then ${price}. Payment is charged to your ${STORE_NAME} account when the free trial ends${
                    endsAt ? ` on ${longDay(endsAt)}` : ''
                  }. The subscription renews automatically unless you cancel at least 24 hours before the end of the free trial or of a period.`
                : `${price}. Payment is charged to your ${STORE_NAME} account when you confirm the purchase. The subscription renews automatically unless you cancel at least 24 hours before the end of a period.`}{' '}
              Manage or cancel it any time in your {STORE_NAME} settings.
            </Text>
            <View className="mt-3 flex-row flex-wrap items-center justify-center gap-x-4 gap-y-2">
              {restoreLink}
              <FooterLink label="Terms of Service" link onPress={() => void openLink(links.terms)} />
              <FooterLink label="Privacy Policy" link onPress={() => void openLink(links.privacy)} />
              {accountLinks}
            </View>
          </Rise>
        </ScrollView>
      ) : (
        <View key="started" className="flex-1 justify-center px-6">
          <View className="items-center">
            <RingingBell />
            <Rise index={0} after={100}>
              <Text accessibilityRole="header" className="mt-4 text-center text-[28px] font-bold leading-[34px] tracking-tight text-ink">
                You&apos;re Premium
              </Text>
            </Rise>
            <Rise index={1} after={100}>
              <Text className="mt-3 text-center text-[16px] leading-[23px] text-muted">
                {started
                  ? started.remindAt
                    ? `Your free trial ends on ${longDay(started.endsAt)}. We'll remind you on ${longDay(started.remindAt)}.`
                    : `Your free trial ends on ${longDay(started.endsAt)}. Notifications are off, so there's no reminder: cancel any time before then in your ${STORE_NAME} settings if you don't want to keep it.`
                  : required
                    ? 'Everything in Weight Class is unlocked.'
                    : 'Unlimited AI scans, Plan tomorrow and the weekly check-in are on.'}
              </Text>
            </Rise>
          </View>
          <Rise index={2} after={100} style={{ marginTop: 28 }}>
            <Button title="Start logging" onPress={finish} />
          </Rise>
        </View>
      )}
    </Screen>
  );
}
