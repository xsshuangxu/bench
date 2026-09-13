/**
 * Feature flags — all default OFF except demo helpers noted below.
 * Typed, remote-overridable later. Product must work with every AI flag off.
 */
export const FEATURE_FLAGS = {
  ai_profile_normalization_enabled: false as boolean,
  ai_openers_enabled: false as boolean,
  ai_matchmaking_enabled: false as boolean,
  phone_verification_enabled: false as boolean,
  payments_enabled: false as boolean,
  single_session_pass_enabled: false as boolean,
  annual_membership_enabled: false as boolean,
  venue_sponsorship_enabled: false as boolean,
  app_clip_entry_enabled: false as boolean,
  user_created_venues_enabled: false as boolean,
  /** Demo-only: skip real GPS and use curated venue list */
  mock_location_enabled: true as boolean,
  /** Never enable in production product sense — precise peer coords are forbidden */
  precise_coordinates_enabled: false as boolean,
  child_profiles_enabled: false as boolean,
  in_app_chat_enabled: false as boolean,
  push_notifications_enabled: false as boolean,
};

export type FeatureFlagKey = keyof typeof FEATURE_FLAGS;

export function isFeatureEnabled(flag: FeatureFlagKey): boolean {
  return FEATURE_FLAGS[flag];
}
