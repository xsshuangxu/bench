export {
  aiService,
  NoOpAIService,
  type AIService,
  type NormalizeProfileInput,
  type NormalizeProfileResult,
  type OpenerInput,
  type OpenerResult,
  type ModerationInput,
  type ModerationResult,
} from '@/src/services/ai';

import { aiService } from '@/src/services/ai';
import { isFeatureEnabled } from '@/src/config/featureFlags';
import type { AdultProfile } from '@/types/bench';

export type AiSuggestion = {
  peerId: string;
  reason: string;
  score: number;
};

/** Matching V1 is deterministic — never AI-backed. */
export async function suggestMatches(
  _self: { topics: string[] },
  _candidates: AdultProfile[],
): Promise<AiSuggestion[]> {
  return [];
}

export async function draftIcebreaker(topic: string): Promise<string | null> {
  if (!isFeatureEnabled('ai_openers_enabled')) {
    return null;
  }
  const result = await aiService.suggestOpeners({ topic });
  return result.suggestions[0] ?? null;
}
