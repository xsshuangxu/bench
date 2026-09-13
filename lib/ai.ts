import { isFeatureEnabled } from '@/lib/featureFlags';
import type { AdultProfile } from '@/types/bench';

export type AiSuggestion = {
  peerId: string;
  reason: string;
  score: number;
};

/**
 * NoOp AI — returns empty suggestions until `aiMatchmaking` is enabled.
 * Keeps the product face-to-face first without automated matching in demo.
 */
export async function suggestMatches(
  _self: { topics: string[] },
  _candidates: AdultProfile[],
): Promise<AiSuggestion[]> {
  if (!isFeatureEnabled('aiMatchmaking')) {
    return [];
  }
  // Placeholder for a future real provider — still no-op in this scaffold.
  return [];
}

export async function draftIcebreaker(_topic: string): Promise<string | null> {
  if (!isFeatureEnabled('aiMatchmaking')) {
    return null;
  }
  return null;
}
