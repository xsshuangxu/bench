import type { Connection, ConnectionStatus, Contact, TopicSignal } from '@/types/bench';

export type RemoteInvite = {
  id: string;
  peer_id: string;
  peer_handle: string | null;
  /** Layer 3 — empty while pending; filled after accept (0014+). */
  peer_first_name?: string | null;
  venue_public_id: string;
  venue_name: string;
  topic: string;
  note: string | null;
  status: string;
  inbound: boolean;
  created_at: string;
};

export type RemoteContact = {
  peer_id: string;
  peer_name: string | null;
  venue_name: string | null;
  topic: string | null;
  created_at: string;
};

export function parseInviteSignals(topic: string, note: string | null): TopicSignal[] {
  if (note) {
    try {
      const parsed = JSON.parse(note) as TopicSignal[];
      if (Array.isArray(parsed) && parsed.every((s) => s && s.kind && s.label)) {
        return parsed;
      }
    } catch {
      // fall through
    }
  }
  const label = (topic || '').trim();
  return label ? [{ kind: 'willing', label }] : [];
}

export function inviteToConnection(row: RemoteInvite): Connection {
  const signals = parseInviteSignals(row.topic, row.note);
  const status = (row.status as ConnectionStatus) || 'pending';
  const handle = (row.peer_handle || 'A').slice(0, 8);
  const firstName =
    status === 'pending'
      ? ''
      : (row.peer_first_name || '').trim() || handle;
  return {
    id: row.id,
    peerId: row.peer_id,
    peerHandle: handle,
    peerFirstName: firstName,
    venuePublicId: row.venue_public_id,
    venueName: row.venue_name,
    status,
    topic: row.topic,
    signals,
    createdAt: row.created_at,
    inbound: Boolean(row.inbound),
  };
}

export function isLocalDemoId(id: string): boolean {
  return /^(c-|m-|a-)/.test(id);
}

export function mergeLiveConnections(
  previous: Connection[],
  live: Connection[],
): Connection[] {
  const prevById = new Map(previous.map((row) => [row.id, row]));
  const mergedLive = live.map((row) => {
    const prev = prevById.get(row.id);
    if (prev?.status === 'completed') {
      return { ...row, status: 'completed' as const };
    }
    return row;
  });
  const liveIds = new Set(live.map((row) => row.id));
  const localOnly = previous.filter(
    (row) => isLocalDemoId(row.id) && !liveIds.has(row.id),
  );
  return [...mergedLive, ...localOnly];
}

export function mergeLiveContacts(
  previous: Contact[],
  live: Contact[],
): Contact[] {
  const liveIds = new Set(live.map((row) => row.peerId));
  const localOnly = previous.filter(
    (row) => isLocalDemoId(row.peerId) && !liveIds.has(row.peerId),
  );
  return [...live, ...localOnly];
}

export function contactFromRow(row: RemoteContact): Contact {
  return {
    peerId: row.peer_id,
    peerName: (row.peer_name || 'A').slice(0, 8),
    venueName: row.venue_name || '',
    topic: row.topic || '',
    createdAt: row.created_at,
  };
}
