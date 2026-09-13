# MVP status

## Current: Mock experiential shell (pre–Milestone 0 complete path)

Runnable Expo web/iOS-first demo with mock backend covering:

Welcome → 18+ → demo login → rules → profile → Here → invite → meet → feedback

Tabs: **Here** / **Connections** / **Me**

### Included

- Expo + TypeScript + Expo Router scaffold
- NoOp `AIService` (`src/services/ai.ts`)
- Free `EntitlementService` (`src/services/entitlements.ts`)
- Typed feature flags default off (`src/config/featureFlags.ts`)
- Coarse venue labels only (no precise peer coordinates)
- Adult-only profile fields (no child identity)

### Not yet (later milestones)

- Sign in with Apple + Supabase Auth/RLS
- Foreground location + PostGIS nearby venues
- Realtime presence
- Push notifications
- Block / report / account deletion backends
- Payments

## Next milestone

**Milestone 0 hardening:** lint/test/CI, env wiring, docs freeze, then Milestone 1 auth/profile CRUD with Supabase.
