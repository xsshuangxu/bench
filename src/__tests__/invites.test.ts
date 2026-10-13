import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  contactFromRow,
  inviteToConnection,
  isLocalDemoId,
  mergeLiveConnections,
  mergeLiveContacts,
  parseInviteSignals,
  type RemoteInvite,
} from '../../lib/inviteMap';
import type { Connection, Contact } from '../../types/bench';

const liveRow: RemoteInvite = {
  id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
  peer_id: '11111111-2222-3333-4444-555555555555',
  peer_handle: 'KaiChen',
  venue_public_id: 'osm-hub',
  venue_name: 'Heroes Park',
  topic: 'Local sales',
  note: JSON.stringify([{ kind: 'willing', label: 'Local sales' }]),
  status: 'pending',
  inbound: true,
  created_at: '2026-09-30T12:00:00.000Z',
};

describe('live invite mapping', () => {
  it('reads tip chips from the invite note', () => {
    const signals = parseInviteSignals(
      'Local sales',
      JSON.stringify([{ kind: 'canShare', label: 'Ops' }]),
    );
    assert.deepEqual(signals, [{ kind: 'canShare', label: 'Ops' }]);
  });

  it('falls back to the topic label when the note is not chips', () => {
    assert.deepEqual(parseInviteSignals('Hiring', 'just a note'), [
      { kind: 'willing', label: 'Hiring' },
    ]);
  });

  it('keeps first name hidden until the other phone accepts', () => {
    const pending = inviteToConnection(liveRow);
    assert.equal(pending.status, 'pending');
    assert.equal(pending.inbound, true);
    assert.equal(pending.peerFirstName, '');
    assert.equal(pending.peerHandle, 'KaiChen');

    const accepted = inviteToConnection({ ...liveRow, status: 'accepted', inbound: false });
    assert.equal(accepted.peerFirstName, 'KaiChen');
    assert.equal(accepted.inbound, false);
  });
});

describe('mergeLiveConnections', () => {
  it('keeps the local demo walkthrough next to live rows', () => {
    const local: Connection = {
      id: 'c-1',
      peerId: 'a-mei',
      peerHandle: 'M',
      peerFirstName: 'Mei',
      venueName: 'Hub',
      status: 'pending',
      topic: 'Hiring',
      signals: [{ kind: 'willing', label: 'Hiring' }],
      createdAt: '2026-09-30T12:00:00.000Z',
    };
    const live = inviteToConnection(liveRow);
    const merged = mergeLiveConnections([local], [live]);
    assert.equal(merged[0].id, live.id);
    assert.equal(merged[1].id, 'c-1');
  });

  it('does not reopen a completed live meet on the next poll', () => {
    const live = inviteToConnection({ ...liveRow, status: 'accepted' });
    const previous: Connection = { ...live, status: 'completed' };
    const merged = mergeLiveConnections([previous], [live]);
    assert.equal(merged[0].status, 'completed');
  });
});

describe('mergeLiveContacts', () => {
  it('replaces live contacts and keeps demo-only rows', () => {
    const demo: Contact = {
      peerId: 'a-mei',
      peerName: 'Mei',
      venueName: 'Hub',
      topic: 'Hiring',
      createdAt: '2026-09-30T12:00:00.000Z',
    };
    const live = contactFromRow({
      peer_id: liveRow.peer_id,
      peer_name: 'KaiChen',
      venue_name: 'Heroes Park',
      topic: 'Local sales',
      created_at: liveRow.created_at,
    });
    const merged = mergeLiveContacts([demo], [live]);
    assert.equal(merged[0].peerId, live.peerId);
    assert.equal(merged[1].peerId, 'a-mei');
  });
});

describe('isLocalDemoId', () => {
  it('treats walkthrough ids as local and UUIDs as live', () => {
    assert.equal(isLocalDemoId('c-1700000000000'), true);
    assert.equal(isLocalDemoId('m-1'), true);
    assert.equal(isLocalDemoId('a-mei'), true);
    assert.equal(isLocalDemoId(liveRow.id), false);
  });
});
