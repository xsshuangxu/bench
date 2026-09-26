/**
 * Feature flags (Product Bible §9) — typed, default OFF.
 * `mock_location_enabled` may be true in the demo shell only.
 */
export const FEATURE_FLAGS = {
  ai_profile_normalization_enabled: false as boolean,
  ai_openers_enabled: false as boolean,
  phone_verification_enabled: false as boolean,
  /** Off until two-sided invites are real. Do not charge demo auto-accepts. */
  payments_enabled: false as boolean,
  single_session_pass_enabled: false as boolean,
  annual_membership_enabled: false as boolean,
  venue_sponsorship_enabled: false as boolean,
  app_clip_entry_enabled: false as boolean,
  /** Crowd pin-drop / “save my GPS as a venue” stays off. Inventory is OSM + ops. */
  user_created_venues_enabled: false as boolean,
  /**
   * Apple Maps hybrid of *listed* playgrounds only.
   * Pins = seeded venues. Tap pin = I’m here. No long-press add.
   * Renders only when the native expo-maps module is in the binary (IPA 8+).
   */
  here_satellite_map_enabled: true as boolean,
  /** Demo-only: skip real GPS and use curated venue list */
  mock_location_enabled: true as boolean,
  /**
   * Demo / development shell: no daily Here / invite quotas.
   * Turn off when shipping real free-tier limits.
   */
  demo_unlimited_entitlements_enabled: true as boolean,
};

export type FeatureFlagKey = keyof typeof FEATURE_FLAGS;

export function isFeatureEnabled(flag: FeatureFlagKey): boolean {
  return FEATURE_FLAGS[flag];
}
