/**
 * Analytics boundary (Product Bible §14).
 * Never log message bodies or exact coordinates.
 */
export type AnalyticsEvent =
  | 'onboarding_completed'
  | 'venue_confirmed'
  | 'presence_started'
  | 'presence_ended'
  | 'invitation_sent'
  | 'invitation_accepted'
  | 'invitation_declined'
  | 'topic_signal_tapped'
  | 'meet_confirmed'
  | 'usefulness_submitted'
  | 'contact_mutual'
  | 'peer_blocked'
  | 'report_submitted'
  | 'demo_reset';

export type AnalyticsProps = Record<string, string | number | boolean | undefined>;

export interface AnalyticsService {
  track(event: AnalyticsEvent, props?: AnalyticsProps): void;
}

/** V0.1 default — no network, safe for demos. */
export class NoOpAnalyticsService implements AnalyticsService {
  track(_event: AnalyticsEvent, _props?: AnalyticsProps): void {
    // intentionally empty
  }
}

export const analyticsService: AnalyticsService = new NoOpAnalyticsService();
