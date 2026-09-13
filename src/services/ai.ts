export type NormalizeProfileInput = {
  displayName: string;
  headline: string;
  bio: string;
  topics: string[];
};

export type NormalizeProfileResult = NormalizeProfileInput;

export type OpenerInput = {
  topic: string;
  peerHeadline?: string;
};

export type OpenerResult = {
  suggestions: string[];
};

export type ModerationInput = {
  text: string;
};

export type ModerationResult = {
  allowed: boolean;
  reasons: string[];
};

/**
 * Optional AI boundary (Product Bible §7).
 * Core Bench flows must work when every AI flag is off.
 */
export interface AIService {
  normalizeProfile(input: NormalizeProfileInput): Promise<NormalizeProfileResult>;
  suggestOpeners(input: OpenerInput): Promise<OpenerResult>;
  classifyModeration(input: ModerationInput): Promise<ModerationResult>;
}

/** V0.1 default — returns empty / passthrough results. */
export class NoOpAIService implements AIService {
  async normalizeProfile(input: NormalizeProfileInput): Promise<NormalizeProfileResult> {
    return input;
  }

  async suggestOpeners(_input: OpenerInput): Promise<OpenerResult> {
    return { suggestions: [] };
  }

  async classifyModeration(_input: ModerationInput): Promise<ModerationResult> {
    return { allowed: true, reasons: [] };
  }
}

export const aiService: AIService = new NoOpAIService();
