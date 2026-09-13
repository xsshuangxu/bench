# MVP status

## Current: Mock experiential shell + Milestone 0 boundaries

Runnable Expo web/iOS-first demo with mock backend covering:

Welcome → 18+ → Login (demo) → Rules → Profile → Here (15/30/60) → Invite (10 min) → Meet → Feedback

Tabs: **Here** / **Connections** / **Me**

### Included

- Expo + TypeScript + Expo Router
- `NoOpAIService` (`src/services/ai.ts`)
- Free `EntitlementService` (`src/services/entitlements.ts`)
- Typed feature flags default off (`src/config/featureFlags.ts`)
- Coarse venue labels only
- Adult-only profile fields
- `.env.example`, docs, typecheck + boundary tests

### Not yet (later milestones)

- Sign in with Apple + Supabase Auth/RLS
- Foreground location + PostGIS nearby venues
- Realtime presence
- Push notifications
- Block / report / account deletion backends
- Payments

## Next milestone

**Milestone 1:** Apple auth, 18+/rules persistence, profile CRUD with avatar, deletion, RLS tests.
