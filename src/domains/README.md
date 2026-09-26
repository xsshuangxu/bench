# Domain modules (Product Bible §9)

Reserved for Milestone 1+ real backend wiring. Keep UI screens thin; put
rules and data access behind these domains.

```text
src/domains/
  auth/
  profiles/
  venues/
  presence/
  invitations/
  connections/
  safety/
  feedback/
  entitlements/
```

Matching loop (invite → accept → meet → keep-in-touch) lives behind
`src/services/matching.ts`. Launch uses `LocalMatchingService`. Next fill
`invitations/` + `connections/` with the same `MATCHING_RPC` names — do not
rewrite the Invite / Meet / Feedback screens.

Here / venue / presence already talk to Supabase. Do not invent a second
product while filling the remaining domains.
