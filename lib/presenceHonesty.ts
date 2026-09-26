import { adultsAtVenue, MOCK_ADULTS } from '@/lib/mockData';
import type { AdultProfile } from '@/types/bench';

/**
 * When Supabase is configured, never invent nearby adults.
 * Mock peers stay on the no-env / web demo path only.
 */
export function adultsVisibleHere(opts: {
  supabaseConfigured: boolean;
  venueId: string | null;
  liveAdults: AdultProfile[];
  blockedPeerIds: string[];
}): AdultProfile[] {
  if (!opts.venueId) return [];
  const visible = (adult: AdultProfile) => !opts.blockedPeerIds.includes(adult.id);
  if (opts.supabaseConfigured) return opts.liveAdults.filter(visible);
  return adultsAtVenue(opts.venueId).filter(visible);
}

/** Invite / meet can use a live presence row or a demo hub adult. */
export function findInvitePeer(
  peerId: string | undefined,
  liveAdults: AdultProfile[],
): AdultProfile | undefined {
  if (!peerId) return undefined;
  return liveAdults.find((adult) => adult.id === peerId) ?? MOCK_ADULTS.find((adult) => adult.id === peerId);
}
