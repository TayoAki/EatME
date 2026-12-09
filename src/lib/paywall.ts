import { useQuery } from '@tanstack/react-query';
import { create } from 'zustand';

import { useSession } from './auth-client';
import { billingSupported, storeHasPremium } from './billing';
import { useBilling } from './queries';

type PaywallState = {
  /** A purchase just went through on the paywall: it stays up for "You're Premium" until "Start logging". */
  welcome: boolean;
  setWelcome: (welcome: boolean) => void;
};

export const usePaywallStore = create<PaywallState>()((set) => ({
  welcome: false,
  setWelcome: (welcome) => set({ welcome }),
}));

/** The store's own answer to "is this account Premium?" (cleared on sign-out with the account's other queries). */
export const storePremiumKey = (userId: string | null) => ['store-premium', userId] as const;

export type HardPaywall =
  | { state: 'open' | 'loading' | 'paywall' }
  | { state: 'error'; message: string; retrying: boolean; retry: () => void };

/**
 * Hard paywall (PLAN.md → Premium): an account the server marks `subscriptionRequired` sees only the paywall until
 * Premium is active, by the server's record or the store's (whichever knows first). `required` comes from the profile.
 */
export function useHardPaywall(required: boolean): HardPaywall {
  const { userId } = useSession();
  const welcome = usePaywallStore((s) => s.welcome);
  const billing = useBilling(required);
  const store = useQuery({
    queryKey: storePremiumKey(userId),
    queryFn: () => storeHasPremium(userId!),
    enabled: required && billingSupported && !!userId,
    staleTime: 60_000,
    retry: 1,
  });
  if (!required) return { state: 'open' };
  if (billing.data?.premium || store.data) return { state: welcome ? 'paywall' : 'open' };
  if (billing.isPending || store.isLoading) return { state: 'loading' };
  if (billing.isError) {
    return { state: 'error', message: billing.error.message, retrying: billing.isFetching, retry: () => void billing.refetch() };
  }
  // The server's switch can be turned off (HARD_PAYWALL=false): its own answer wins over the profile's.
  return { state: billing.data?.subscriptionRequired === false ? 'open' : 'paywall' };
}
