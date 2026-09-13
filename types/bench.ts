export type Venue = {
  id: string;
  name: string;
  areaLabel: string; // coarse area only — never precise coords
  openUntil: string;
  adultsPresent: number;
};

export type AdultProfile = {
  id: string;
  displayName: string;
  headline: string;
  topics: string[];
  availabilityMinutes: number;
  venueId: string;
};

export type ConnectionStatus = 'pending' | 'accepted' | 'declined' | 'completed';

export type Connection = {
  id: string;
  peerId: string;
  peerName: string;
  venueName: string;
  status: ConnectionStatus;
  topic: string;
  createdAt: string;
};

export type MeetSession = {
  id: string;
  connectionId: string;
  peerName: string;
  venueName: string;
  topic: string;
  startedAt: string;
  durationMinutes: number;
};

export type FeedbackRating = 1 | 2 | 3 | 4 | 5;

export type FeedbackResult = {
  rating: FeedbackRating;
  note: string;
  didMeet: boolean;
  wasUseful: boolean;
  wantKeepInTouch: boolean;
};

export type Contact = {
  peerId: string;
  peerName: string;
  venueName: string;
  topic: string;
  createdAt: string;
};

export type UserProfile = {
  displayName: string;
  headline: string;
  topics: string[];
  bio: string;
};

export type PresenceMinutes = 15 | 30 | 60;

export type OnboardingStep =
  | 'welcome'
  | 'age'
  | 'login'
  | 'rules'
  | 'profile'
  | 'done';
