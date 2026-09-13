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

Until Supabase lands, the clickable shell uses `context/AppContext.tsx` +
`lib/mockData.ts`. Do not invent features outside the MVP while filling these in.
