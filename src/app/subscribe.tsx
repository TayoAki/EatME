import { PremiumPaywall } from '@/components/premium/premium-paywall';

/**
 * Hard paywall (PLAN.md → Premium): the only screen an account that needs Weight Class Premium sees until it has it.
 * The root layout routes here and back (`useHardPaywall`).
 */
export default function SubscribeScreen() {
  return <PremiumPaywall mode="required" />;
}
