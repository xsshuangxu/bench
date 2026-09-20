import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { FEATURE_FLAGS, isFeatureEnabled } from '../config/featureFlags';
import { aiService, NoOpAIService } from '../services/ai';
import {
  analyticsService,
  NoOpAnalyticsService,
  type AnalyticsEvent,
} from '../services/analytics';
import { entitlementService, FREE_LIMITS } from '../services/entitlements';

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

  it('keeps venue pin-drop and satellite map off until a native MapKit build', () => {
    assert.equal(isFeatureEnabled('user_created_venues_enabled'), false);
    assert.equal(isFeatureEnabled('here_satellite_map_enabled'), false);
  });

  it('keeps demo entitlements unlimited during development', () => {
    assert.equal(FEATURE_FLAGS.demo_unlimited_entitlements_enabled, true);
  });
});

describe('demo entitlements bypass', () => {
  it('allows Here opens even after free quota is exhausted', async () => {
    const { canOpenHere, isDemoUnlimited } = await import('../../lib/entitlements');
    assert.equal(isDemoUnlimited(), true);
    assert.equal(
      canOpenHere({ hereOpensUsed: 99, invitesUsed: 99, activeMeets: 0 }),
      true,
    );
  });
});

describe('NoOpAnalyticsService', () => {
  it('accepts bible north-star events without throwing', () => {
    const events: AnalyticsEvent[] = [
      'onboarding_completed',
      'venue_confirmed',
      'presence_started',
      'invitation_sent',
      'invitation_accepted',
      'topic_signal_tapped',
      'meet_confirmed',
      'usefulness_submitted',
      'contact_mutual',
      'report_submitted',
    ];
    assert.ok(analyticsService instanceof NoOpAnalyticsService);
    for (const event of events) {
      analyticsService.track(event, { demo: true });
    }
  });
});
