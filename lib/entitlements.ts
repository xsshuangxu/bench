export {
  COMMERCE_PLAN,
  entitlementService,
  FreeEntitlementService,
  FREE_LIMITS,
  type AccessReason,
  type EntitlementService,
} from '@/src/services/entitlements';

import { FREE_LIMITS } from '@/src/services/entitlements';
import { isFeatureEnabled } from '@/src/config/featureFlags';

/** Documented free-tier ceilings (enforced only when demo unlimited is off). */
export const FREE_ENTITLEMENTS = {
  dailyHereOpens: FREE_LIMITS.dailyPresenceStarts,
  dailyInvites: FREE_LIMITS.dailyInvitations,
  concurrentMeets: FREE_LIMITS.concurrentMeets,
  requireFeedbackAfterMeet: true,
} as const;

export type EntitlementUsage = {
  hereOpensUsed: number;
  invitesUsed: number;
  activeMeets: number;
};

export function isDemoUnlimited(): boolean {
  return isFeatureEnabled('demo_unlimited_entitlements_enabled');
}

export function canOpenHere(usage: EntitlementUsage): boolean {
  if (isDemoUnlimited()) return true;
  return usage.hereOpensUsed < FREE_ENTITLEMENTS.dailyHereOpens;
}

export function canSendInvite(usage: EntitlementUsage): boolean {
  if (isDemoUnlimited()) return true;
  return (
    usage.invitesUsed < FREE_ENTITLEMENTS.dailyInvites &&
    usage.activeMeets < FREE_ENTITLEMENTS.concurrentMeets
  );
}

export function remainingHereOpens(usage: EntitlementUsage): number {
  if (isDemoUnlimited()) return Number.POSITIVE_INFINITY;
  return Math.max(0, FREE_ENTITLEMENTS.dailyHereOpens - usage.hereOpensUsed);
}

export function remainingInvites(usage: EntitlementUsage): number {
  if (isDemoUnlimited()) return Number.POSITIVE_INFINITY;
  return Math.max(0, FREE_ENTITLEMENTS.dailyInvites - usage.invitesUsed);
}
