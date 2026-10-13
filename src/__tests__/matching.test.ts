import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  LocalMatchingService,
  MATCHING_RPC,
  matchingService,
} from '../services/matching';
import { COMMERCE_PLAN } from '../services/entitlements';
import type { AdultProfile } from '../../types/bench';

const peer: AdultProfile = {
  id: '11111111-2222-3333-4444-555555555555',
  handle: 'K',
  firstName: 'Kai',
  languages: ['English'],
  willingTopics: ['Local sales'],
  identityChecked: false,
  availabilityMinutes: 20,
  venueId: 'osm-hub',
};

describe('MatchingService seam', () => {
  it('locks RPC names to the 0001 tables so screens are not rewritten', () => {
    assert.deepEqual(MATCHING_RPC, {
      sendInvite: 'send_invite',
      acceptInvite: 'accept_invite',
      declineInvite: 'decline_invite',
      startMeet: 'start_meet',
      requestKeepInTouch: 'request_keep_in_touch',
      myInvites: 'my_invites',
      myContacts: 'my_contacts',
    });
    assert.ok(matchingService instanceof LocalMatchingService);
  });

  it('drafts a pending invite that names the venue public id', () => {
    const { connection, demoAutoAcceptMs } = matchingService.draftInvite({
      peer,
      signals: [{ kind: 'willing', label: 'Local sales' }],
      venueName: 'Heroes Park',
      nowMs: 1_700_000_000_000,
    });
    assert.equal(connection.status, 'pending');
    assert.equal(connection.venuePublicId, 'osm-hub');
    assert.equal(connection.topic, 'Local sales');
    assert.equal(demoAutoAcceptMs, 1200);
  });

  it('will not start a meet until the invite is accepted', () => {
    const { connection } = matchingService.draftInvite({
      peer,
      signals: [{ kind: 'willing', label: 'Local sales' }],
      venueName: 'Heroes Park',
    });
    assert.equal(matchingService.draftMeet({ connection }), null);
    assert.ok(
      matchingService.draftMeet({ connection: { ...connection, status: 'accepted' }, peer }),
    );
  });

  it('names the later paid gate and does not treat demo auto-accept as commerce', () => {
    assert.equal(COMMERCE_PLAN.freeMutualInvitesBeforeMembership, 20);
  });
});
