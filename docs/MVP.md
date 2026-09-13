# MVP status

## Current: Mock experiential shell + Milestone 0 hardened + web demo link

**Live demo:** https://mechanics-schemes-programmer-investigated.trycloudflare.com  
**Permanent (after Pages enable):** https://xsshuangxu.github.io/bench/ — see `docs/DEPLOY.md`

Runnable Expo web/iOS-first demo with mock backend covering:

Welcome → 18+ → Login (demo) → Rules → Profile → Here (15/30/60 + end time) → Invite (10 min) → Meet → Feedback (meet/useful/keep-in-touch) → Connections / contacts

Also: honest empty venue, block/report stubs, NoOp analytics, SQL schema draft, CI.

### Included

- Expo + TypeScript + Expo Router
- `NoOpAIService`, free `EntitlementService`, `NoOpAnalyticsService`
- Typed feature flags default off
- Coarse venue labels only; quiet venue with zero adults
- Adult-only profile fields
- `.env.example`, docs, typecheck + boundary tests, GitHub Actions CI
- `supabase/migrations/0001_init.sql` draft (not applied)

### Not yet (needs your accounts)

- Sign in with Apple + Supabase project/keys
- Foreground location + PostGIS nearby
- Realtime presence
- Push (EAS + APNs)
- Production RLS policies + TestFlight

## Next milestone

**Milestone 1:** Apple auth, 18+/rules persistence, profile CRUD + avatar, account deletion, RLS tests.

Ask when you have: Apple Developer team access, Supabase project URL/anon key (names in `.env.example`), and whether EAS should use a personal or org account.
