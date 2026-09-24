# Architecture

Modular monolith: one Expo client, one managed backend later (Supabase).

## Client layout (current)

```text
app/                 Expo Router screens
  onboarding/
  (tabs)/            Here · Connections · Me
  invite/ meet/ feedback/
src/
  config/            feature flags
  services/          ai, entitlements, analytics (typed boundaries)
  domains/           reserved for Milestone 1+ (see README there)
  __tests__/
lib/                 mock data + thin helpers used by the shell
context/             demo AppContext (mock state)
supabase/migrations/ schema draft (not applied yet)
components/ ui/
docs/
```

## Boundaries

- `AIService` — `NoOpAIService` until AI flags enabled
- `EntitlementService` — free adapter; no payments in V0.1
- `AnalyticsService` — `NoOpAnalyticsService`; never logs message bodies or exact coords
- Feature flags — typed, default false (`mock_location_enabled` may be true in demo)
- Presence / invites become server-time owned once Supabase lands

## Privacy invariants

- Venue-level presence only
- No child identity fields anywhere in schema or client models
- Exact lookup coordinates (when added) stay server-side / short-lived
- Satellite pins (when shipped) are public playgrounds already in inventory — never a user GPS drop, never peer pins
