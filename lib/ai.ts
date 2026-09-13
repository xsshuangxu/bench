export { aiService, NoOpAIService, type AIService } from '@/src/services/ai';
import { aiService } from '@/src/services/ai';
import { isFeatureEnabled } from '@/src/config/featureFlags';
import type { AdultProfile } from '@/types/bench';

export type AiSuggestion = {
  peerId: string;
  reason: string;
  score: number;
};

/** Convenience NoOp path used by the mock shell. */
export async function suggestMatches(
  _self: { topics: string[] },
  _candidates: AdultProfile[],
): Promise<AiSuggestion[]> {
  if (!isFeatureEnabled('ai_matchmaking_enabled')) {
    return [];
  }
  return [];
}

export async function draftIcebreaker(topic: string): Promise<string | null> {
  if (!isFeatureEnabled('ai_openers_enabled')) {
    return null;
  }
  const result = await aiService.suggestOpeners({ topic });
  return result.suggestions[0] ?? null;
}
