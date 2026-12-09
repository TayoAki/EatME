import { useLocalSearchParams } from 'expo-router';

import { PremiumPaywall } from '@/components/premium/premium-paywall';

/**
 * The optional Premium offer, once, right after a free-plan account's plan is saved (`usePremiumOfferAfterSignUp`), and
 * only when the store says this person can still get a free trial. In development, `?preview=1` shows it with sample
 * prices, and `?preview=1&required=1` shows the hard paywall's version (`/subscribe`) the same way.
 */
export default function PremiumOfferScreen() {
  const { preview, required } = useLocalSearchParams<{ preview?: string; required?: string }>();
  const previewing = __DEV__ && preview === '1';
  return <PremiumPaywall mode={previewing && required === '1' ? 'required' : 'offer'} preview={previewing} />;
}
