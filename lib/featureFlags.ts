/**
 * Feature flags — all default OFF for the demo scaffold.
 * Toggle locally when experimenting; do not enable in production without review.
 */
export const FEATURE_FLAGS = {
  /** Paid boost for Here visibility */
  paidBoost: false as boolean,
  /** Live GPS / precise coordinates (explicitly forbidden for v1 product) */
  preciseCoordinates: false as boolean,
  /** Child identity or dependent profiles (explicitly out of scope) */
  childProfiles: false as boolean,
  /** Real AI match suggestions (use NoOp AI until enabled) */
  aiMatchmaking: false as boolean,
  /** Push notifications */
  pushNotifications: false as boolean,
  /** In-app chat (product is face-to-face first) */
  inAppChat: false as boolean,
};

export type FeatureFlagKey = keyof typeof FEATURE_FLAGS;

export function isFeatureEnabled(flag: FeatureFlagKey): boolean {
  return FEATURE_FLAGS[flag];
}
