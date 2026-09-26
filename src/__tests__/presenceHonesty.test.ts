import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { adultsAtVenue } from '../../lib/mockData';
import { adultsVisibleHere, findInvitePeer } from '../../lib/presenceHonesty';
import type { AdultProfile } from '../../types/bench';

const HUB = 'osm-13909d1b6a52';

const live: AdultProfile = {
  id: '11111111-2222-3333-4444-555555555555',
  handle: 'K',
  firstName: '',
  languages: [],
  willingTopics: ['Local sales'],
  identityChecked: false,
  availabilityMinutes: 20,
  venueId: HUB,
};

describe('adultsVisibleHere', () => {
  it('uses mock hub peers only when Supabase is off', () => {
    const rows = adultsVisibleHere({
      supabaseConfigured: false,
      venueId: HUB,
      liveAdults: [],
      blockedPeerIds: [],
    });
    assert.equal(rows.length, adultsAtVenue(HUB).length);
    assert.ok(rows.some((row) => row.id === 'a-mei'));
  });

  it('does not invent mock peers when Supabase is on and presence is empty', () => {
    const rows = adultsVisibleHere({
      supabaseConfigured: true,
      venueId: HUB,
      liveAdults: [],
      blockedPeerIds: [],
    });
    assert.deepEqual(rows, []);
  });

  it('shows live adults when Supabase is on', () => {
    const rows = adultsVisibleHere({
      supabaseConfigured: true,
      venueId: HUB,
      liveAdults: [live],
      blockedPeerIds: [],
    });
    assert.deepEqual(
      rows.map((row) => row.id),
      [live.id],
    );
  });
});

describe('findInvitePeer', () => {
  it('resolves a live presence id', () => {
    const peer = findInvitePeer(live.id, [live]);
    assert.equal(peer?.handle, 'K');
  });

  it('still resolves demo hub adults', () => {
    const peer = findInvitePeer('a-mei', []);
    assert.equal(peer?.firstName, 'Mei');
  });
});
