export type AccessReason = 'free' | 'denied' | 'quota_exhausted';

/**
 * Commerce boundary (Product Bible §15).
 * V0.1 ships a free adapter only — no payments.
 */
export interface EntitlementService {
  canStartPresence(userId: string, venueId: string): Promise<boolean>;
  canSendInvitation(userId: string, venueId: string): Promise<boolean>;
  getAccessReason(userId: string, venueId: string): Promise<AccessReason>;
}

export const FREE_LIMITS = {
  dailyPresenceStarts: 3,
  dailyInvitations: 5,
  maxOpenInvites: 3,
  concurrentMeets: 1,
} as const;

/**
 * Named later gate. Do not enforce until matching is two-sided.
 * Count **completed mutual invites** from `send_invite` / `accept_invite`,
 * never local demo auto-accepts.
 */
export const COMMERCE_PLAN = {
  freeMutualInvitesBeforeMembership: 20,
} as const;

export class FreeEntitlementService implements EntitlementService {
  async canStartPresence(_userId: string, _venueId: string): Promise<boolean> {
    return true;
  }

  async canSendInvitation(_userId: string, _venueId: string): Promise<boolean> {
    return true;
  }

  async getAccessReason(_userId: string, _venueId: string): Promise<AccessReason> {
    return 'free';
  }
}

export const entitlementService: EntitlementService = new FreeEntitlementService();
