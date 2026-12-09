import { useQuery } from '@tanstack/react-query';
import { Text, View } from 'react-native';

import { billingSupported, packagePrice, premiumOptions, premiumPackages, STORE_NAME } from '@/lib/billing';
import { premiumOptionsKey } from '@/lib/premium-offer';
import { useFeatures } from '@/lib/queries';

/**
 * What Weight Class costs, before the account is made (payments on only; Apple 3.1.2: no surprise after sign-up).
 * With the hard paywall (an app that can sell Premium, the server's switch on) it says a subscription is needed, with
 * the store's prices and a free trial only when the store will give one. Otherwise it's the free plan's note. Without
 * a store (web, Expo Go) the note says where the price will be shown.
 */
export function PricingNote() {
  const features = useFeatures();
  const payments = !!features.data?.payments;
  const hard = payments && !!features.data?.hardPaywall && billingSupported;
  const packages = useQuery({
    queryKey: ['premium-packages', null],
    queryFn: () => premiumPackages(null),
    enabled: payments && billingSupported && !hard,
    staleTime: 10 * 60_000,
  });
  const options = useQuery({
    queryKey: premiumOptionsKey(null),
    queryFn: () => premiumOptions(null),
    enabled: hard,
    staleTime: 10 * 60_000,
  });
  if (!payments) return null;

  if (hard) {
    const list = options.data ?? [];
    const plans = ['ANNUAL', 'MONTHLY'].flatMap((type) => list.filter((option) => option.pkg.packageType === type));
    const prices = (plans.length > 0 ? plans : list).map((option) => packagePrice(option.pkg)).join(' or ');
    const trial = list.find((option) => option.trial)?.trial;
    return (
      <View className="mt-7 rounded-card border border-line p-4">
        <Text className="text-[18px] font-semibold text-ink">Weight Class Premium</Text>
        <Text className="mt-1 text-[15px] leading-[21px] text-muted">
          Weight Class needs a Weight Class Premium subscription
          {prices
            ? `: ${prices}${trial ? `, ${trial.charAt(0).toLowerCase()}${trial.slice(1)} first` : ''}`
            : ` (the ${STORE_NAME} shows the price before you pay)`}
          . You choose a plan after making your account, and you can cancel any time in your {STORE_NAME} settings.
        </Text>
      </View>
    );
  }

  const monthly = packages.data?.find((p) => p.packageType === 'MONTHLY') ?? packages.data?.[0];
  return (
    <View className="mt-7 rounded-card border border-line p-4">
      <Text className="text-[18px] font-semibold text-ink">Free to use</Text>
      <Text className="mt-1 text-[15px] leading-[21px] text-muted">
        {features.data?.freeScansPerDay ?? 3} AI scans a day, plus barcodes, food search and all your goals — free, for
        good. Premium adds unlimited AI scans, the weekly check-in and Plan tomorrow
        {monthly ? ` for ${packagePrice(monthly)}` : ' (the store shows the price before you pay)'}. It&apos;s optional,
        and you can cancel any time.
      </Text>
    </View>
  );
}
