import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { aiService, NoOpAIService } from '../services/ai';
import { entitlementService, FREE_LIMITS } from '../services/entitlements';
import { FEATURE_FLAGS, isFeatureEnabled } from '../config/featureFlags';

describe('NoOpAIService', () => {
  it('returns empty openers', async () => {
    const result = await aiService.suggestOpeners({ topic: 'Partnerships' });
    assert.deepEqual(result.suggestions, []);
  });

  it('passes through profile normalization', async () => {
    const input = {
      displayName: 'Alex',
      headline: 'Operator',
      bio: 'Hello',
      topics: ['Product'],
    };
    assert.deepEqual(await aiService.normalizeProfile(input), input);
  });

  it('allows moderation by default', async () => {
    const result = await aiService.classifyModeration({ text: 'hi' });
    assert.equal(result.allowed, true);
  });

  it('is an instance of NoOpAIService', () => {
    assert.ok(aiService instanceof NoOpAIService);
  });
});

describe('FreeEntitlementService', () => {
  it('allows presence and invites for free tier', async () => {
    assert.equal(await entitlementService.canStartPresence('u1', 'v1'), true);
    assert.equal(await entitlementService.canSendInvitation('u1', 'v1'), true);
    assert.equal(await entitlementService.getAccessReason('u1', 'v1'), 'free');
  });

  it('exposes free limits', () => {
    assert.equal(FREE_LIMITS.dailyPresenceStarts, 3);
    assert.equal(FREE_LIMITS.dailyInvitations, 5);
  });
});

describe('feature flags', () => {
  it('keeps AI and payments off by default', () => {
    assert.equal(isFeatureEnabled('ai_profile_normalization_enabled'), false);
    assert.equal(isFeatureEnabled('ai_openers_enabled'), false);
    assert.equal(isFeatureEnabled('payments_enabled'), false);
  });

  it('allows mock location in demo', () => {
    assert.equal(FEATURE_FLAGS.mock_location_enabled, true);
  });
});
