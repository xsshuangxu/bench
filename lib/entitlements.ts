/**
 * Free-tier entitlements for the demo.
 * Paid / boost features stay gated behind feature flags (default off).
 */
export const FREE_ENTITLEMENTS = {
  /** Daily Here opens (venue presence) */
  dailyHereOpens: 3,
  /** Pending invites you can send per day */
  dailyInvites: 5,
  /** Max active meet sessions */
  concurrentMeets: 1,
  /** Feedback required before next invite after a meet */
  requireFeedbackAfterMeet: true,
} as const;

export type EntitlementUsage = {
  hereOpensUsed: number;
  invitesUsed: number;
  activeMeets: number;
};

export function canOpenHere(usage: EntitlementUsage): boolean {
  return usage.hereOpensUsed < FREE_ENTITLEMENTS.dailyHereOpens;
}

export function canSendInvite(usage: EntitlementUsage): boolean {
  return (
    usage.invitesUsed < FREE_ENTITLEMENTS.dailyInvites &&
    usage.activeMeets < FREE_ENTITLEMENTS.concurrentMeets
  );
}

export function remainingHereOpens(usage: EntitlementUsage): number {
  return Math.max(0, FREE_ENTITLEMENTS.dailyHereOpens - usage.hereOpensUsed);
}

export function remainingInvites(usage: EntitlementUsage): number {
  return Math.max(0, FREE_ENTITLEMENTS.dailyInvites - usage.invitesUsed);
}
