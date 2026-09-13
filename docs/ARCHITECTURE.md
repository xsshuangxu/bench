# Architecture

Modular monolith: one Expo client, one managed backend later (Supabase).

## Client layout (current)

```text
app/                 Expo Router screens
  onboarding/
  (tabs)/            Here · Connections · Me
  invite/ meet/ feedback/
src/
  config/            feature flags, env
  services/          ai, entitlements (typed boundaries)
  domains/           (reserved for auth, venues, presence, …)
lib/                 mock data + thin helpers used by the shell
context/             demo AppContext (mock state)
components/ ui/
docs/
```

## Boundaries

- `AIService` — NoOp until AI flags enabled
- `EntitlementService` — free adapter; no payments in V0.1
- Feature flags — typed, default false
- Presence / invites will be server-time owned once Supabase lands
