import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { inviteToConnection, type RemoteInvite } from '../../lib/inviteMap';
import { isLivePeerId } from '../../lib/safety';
import { MATCHING_RPC } from '../../src/services/matching';

describe('isLivePeerId', () => {
  it('accepts UUIDs and rejects demo walkthrough ids', () => {
    assert.equal(isLivePeerId('11111111-2222-3333-4444-555555555555'), true);
    assert.equal(isLivePeerId('a-mei'), false);
    assert.equal(isLivePeerId('c-123'), false);
    assert.equal(isLivePeerId('not-a-uuid'), false);
  });
});

describe('invite Layer-3 first name', () => {
  const base: RemoteInvite = {
    id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    peer_id: '11111111-2222-3333-4444-555555555555',
    peer_handle: 'KaiChen',
    venue_public_id: 'osm-hub',
    venue_name: 'Heroes Park',
    topic: 'Local sales',
    note: null,
    status: 'pending',
    inbound: true,
    created_at: '2026-09-30T12:00:00.000Z',
  };

  it('keeps first name empty while pending', () => {
    const pending = inviteToConnection({ ...base, peer_first_name: 'Kai' });
    assert.equal(pending.peerFirstName, '');
  });

  it('uses peer_first_name after accept when the server sends it', () => {
    const accepted = inviteToConnection({
      ...base,
      status: 'accepted',
      peer_first_name: 'Kai',
    });
    assert.equal(accepted.peerFirstName, 'Kai');
  });

  it('falls back to handle when first name is blank after accept', () => {
    const accepted = inviteToConnection({
      ...base,
      status: 'accepted',
      peer_first_name: '',
    });
    assert.equal(accepted.peerFirstName, 'KaiChen');
  });
});

describe('matching RPC surface', () => {
  it('still exposes decline for the Connections UI', () => {
    assert.equal(MATCHING_RPC.declineInvite, 'decline_invite');
  });
});
