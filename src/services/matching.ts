import { suggestedOpener } from '@/lib/mockData';
import type {
  AdultProfile,
  Connection,
  Contact,
  FeedbackResult,
  MeetSession,
  TopicSignal,
} from '@/types/bench';

/**
 * North-star loop (do not invent a second product around this):
 * same venue → topic overlap → invite → accept → 10-minute meet → mutual keep-in-touch.
 *
 * Screens stay. When Supabase is on, AppContext calls these RPCs
 * (`lib/invites.ts`). LocalMatchingService is only the no-env walkthrough.
 *
 * RPCs (tables in `0001_init.sql`, functions in `0013_live_invites.sql`
 * + safety in `0014_safety_moderation.sql`):
 *   send_invite, accept_invite, decline_invite, start_meet,
 *   request_keep_in_touch, my_invites, my_contacts
 */
export const MATCHING_RPC = {
  sendInvite: 'send_invite',
  acceptInvite: 'accept_invite',
  declineInvite: 'decline_invite',
  startMeet: 'start_meet',
  requestKeepInTouch: 'request_keep_in_touch',
  myInvites: 'my_invites',
  myContacts: 'my_contacts',
} as const;

export type DraftInviteInput = {
  peer: AdultProfile;
  signals: TopicSignal[];
  venueName: string;
  nowMs?: number;
};

export type DraftInviteResult = {
  connection: Connection;
  /**
   * Launch mock only: this phone pretends the peer accepted.
   * A real adapter must omit this. The other adult accepts on their device.
   */
  demoAutoAcceptMs?: number;
};

export type DraftMeetInput = {
  connection: Connection;
  peer?: AdultProfile;
  nowIso?: string;
};

export type ApplyKeepInTouchInput = {
  session: MeetSession;
  connection: Connection;
  result: FeedbackResult;
  existing: Contact[];
};

export type ApplyKeepInTouchResult = {
  contacts: Contact[];
  /**
   * Launch mock may write a contact from one tap.
   * Real adapter writes only after both adults say yes (`request_keep_in_touch`).
   */
  mutual: boolean;
};

export interface MatchingService {
  draftInvite(input: DraftInviteInput): DraftInviteResult;
  draftMeet(input: DraftMeetInput): MeetSession | null;
  applyKeepInTouch(input: ApplyKeepInTouchInput): ApplyKeepInTouchResult;
}

export class LocalMatchingService implements MatchingService {
  draftInvite(input: DraftInviteInput): DraftInviteResult {
    const nowMs = input.nowMs ?? Date.now();
    const topic = input.signals.map((signal) => signal.label).join(' · ');
    const connection: Connection = {
      id: `c-${nowMs}`,
      peerId: input.peer.id,
      peerHandle: input.peer.handle,
      peerFirstName: input.peer.firstName,
      venuePublicId: input.peer.venueId,
      venueName: input.venueName,
      status: 'pending',
      topic,
      signals: input.signals,
      createdAt: new Date(nowMs).toISOString(),
    };
    return { connection, demoAutoAcceptMs: 1200 };
  }

  draftMeet(input: DraftMeetInput): MeetSession | null {
    const { connection, peer } = input;
    if (connection.status !== 'accepted') return null;
    return {
      id: `m-${Date.now()}`,
      connectionId: connection.id,
      peerFirstName: connection.peerFirstName,
      venueName: connection.venueName,
      topic: connection.topic,
      signals: connection.signals ?? [],
      startedAt: input.nowIso ?? new Date().toISOString(),
      durationMinutes: 10,
      clothingCue: peer?.clothingCue,
      softBackground: peer?.softBackground,
      suggestedOpener: peer
        ? suggestedOpener(connection.topic, peer)
        : `Got ~10 minutes for ${connection.topic}?`,
    };
  }

  applyKeepInTouch(input: ApplyKeepInTouchInput): ApplyKeepInTouchResult {
    let contacts = input.existing;
    if (input.result.wantKeepInTouch) {
      const exists = contacts.some((row) => row.peerId === input.connection.peerId);
      if (!exists) {
        contacts = [
          {
            peerId: input.connection.peerId,
            peerName: input.connection.peerFirstName,
            venueName: input.connection.venueName,
            topic: input.connection.topic,
            createdAt: new Date().toISOString(),
          },
          ...contacts,
        ];
      }
    }
    return { contacts, mutual: input.result.wantKeepInTouch };
  }
}

export const matchingService: MatchingService = new LocalMatchingService();
