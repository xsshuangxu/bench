export type VenueType =
  | 'public_playground'
  | 'indoor_play_center'
  | 'trampoline_park'
  | 'family_entertainment'
  | 'other';

export type Venue = {
  id: string;
  name: string;
  areaLabel: string; // coarse area only — never precise coords
  venueType: VenueType;
  openUntil: string;
  adultsPresent: number;
  /** Nearby RPC only — rounded meters from this phone, never a peer pin. */
  distanceM?: number;
  /** Meters east of this phone. Local sketch only — not WGS84. */
  eastM?: number;
  /** Meters north of this phone. Local sketch only — not WGS84. */
  northM?: number;
  /**
   * Public playground WGS84 for this device’s satellite picker only.
   * Never sent to peers. Never a user-dropped GPS point.
   */
  lat?: number;
  lon?: number;
};

export const VENUE_TYPE_LABEL: Record<VenueType, string> = {
  public_playground: 'Public playground',
  indoor_play_center: 'Indoor play',
  trampoline_park: 'Trampoline park',
  family_entertainment: 'Family entertainment',
  other: 'Play venue',
};

/** Layer-2 peer card — no company, title, or résumé. */
export type AdultProfile = {
  id: string;
  /** Initial or chosen handle shown before accept */
  handle: string;
  /** Unlocked only after mutual accept */
  firstName: string;
  languages: string[];
  availabilityMinutes: number;
  /** 愿意聊 */
  willingTopics: string[];
  /** 可以分享 — optional */
  canShare?: string;
  /** 想听听 — optional */
  wantToHear?: string;
  identityChecked: boolean;
  /** Layer 3 — voluntary clothing cue */
  clothingCue?: string;
  /** Layer 3 — optional one-line soft background */
  softBackground?: string;
  venueId: string;
};

export type ConnectionStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'expired'
  | 'completed';

/** Tap on a peer’s 愿意聊 / 可以分享 — multi-select talk anchors before invite. */
export type TopicSignalKind = 'willing' | 'canShare';

export type TopicSignal = {
  kind: TopicSignalKind;
  label: string;
};

export function topicSignalKey(signal: TopicSignal): string {
  return `${signal.kind}:${signal.label}`;
}

export function formatTopicSignal(signal: TopicSignal): string {
  return signal.kind === 'willing' ? `愿意聊 · ${signal.label}` : `可以分享 · ${signal.label}`;
}

export type Connection = {
  id: string;
  peerId: string;
  peerHandle: string;
  peerFirstName: string;
  /** `venues.public_id` — required when `send_invite` is live. */
  venuePublicId?: string;
  venueName: string;
  status: ConnectionStatus;
  /** Primary label for lists (first signal or fallback). */
  topic: string;
  /** Multi-select talk anchors the peer was tipped about. */
  signals: TopicSignal[];
  createdAt: string;
  /** True when this phone is the invitee (show Accept). */
  inbound?: boolean;
};

export type MeetSession = {
  id: string;
  connectionId: string;
  peerFirstName: string;
  venueName: string;
  topic: string;
  signals: TopicSignal[];
  startedAt: string;
  durationMinutes: number;
  clothingCue?: string;
  softBackground?: string;
  suggestedOpener: string;
};

/** Post-meet screen collects only mutual keep-in-touch — no ratings/notes. */
export type FeedbackResult = {
  wantKeepInTouch: boolean;
};

export type Contact = {
  peerId: string;
  peerName: string;
  venueName: string;
  topic: string;
  createdAt: string;
};

/** Lightweight adult session profile — minimize typing. */
export type UserProfile = {
  handle: string;
  firstName: string;
  languages: string[];
  willingTopics: string[];
  canShare?: string;
  wantToHear?: string;
};

export type PresenceMinutes = 15 | 30 | 60;

export type OnboardingStep =
  | 'welcome'
  | 'age'
  | 'login'
  | 'rules'
  | 'profile'
  | 'done';

/** Curated chips for 愿意聊 — free text only as overflow later. */
export const WILLING_TOPIC_CHIPS = [
  'Side project',
  'Local sales',
  'Hiring',
  'Product idea',
  'Partnerships',
  'Fundraising',
  'Ops / systems',
  'Design craft',
  'Parent founders',
  'Local collabs',
] as const;
