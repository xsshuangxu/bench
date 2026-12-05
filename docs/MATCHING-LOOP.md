# Matching loop — north star

**End state:** two adults already at the same play venue, open on overlapping topics they are willing to discuss *now*, invite → accept → meet face-to-face for ~10 minutes, then keep in touch only if both say yes. If that loop feels valuable, later: a free run of mutual invites, then a membership.

Everything else (maps, OSM, Apple, delete account, Android) exists to serve this loop. Do not grow a second product around it.

## Live vs walkthrough (no rewrite)

| Step | When Supabase is on (TestFlight / IPA) | No-env walkthrough | Keep / do not rebuild |
|------|----------------------------------------|--------------------|------------------------|
| Same venue | Live `nearby_venues` + I’m here | Same screens | Here screen |
| See who’s open | Live `adults_at_venue` (or honest empty) | Mock hub adults | Here people list |
| Tip topics + invite | `send_invite` — stays pending | `LocalMatchingService` auto-accepts | Invite screen |
| Other person accepts / declines | Their phone: Connections → **Accept** / **Decline** | Simulated accept on this phone | Connections |
| Block / report | `block_user` / `report_user` (`0014`) | Local block list only | Invite + Me |
| 10-minute meet | `start_meet` | Local session | Meet / feedback screens |
| Keep in touch | `request_keep_in_touch` only if **both** yes; `my_contacts` | One tap writes a local contact | Feedback copy |
| Charge | Flag off | Do not count auto-accepts | `EntitlementService` |

Screens stay. `AppContext` calls `lib/invites.ts`. Tables are in `supabase/migrations/0001_init.sql`. Functions are in `0013_live_invites.sql`. RPC names are locked in `src/services/matching.ts` → `MATCHING_RPC`.

No push yet. Each phone polls `my_invites` / `my_contacts` every 15 seconds while signed in.

## Do not

- Auto-accept on the sender’s phone when Supabase is on
- Count local auto-accepts toward a “20 free invites” quota
- Put payments, feeds, or titles on the Here card
- Rebuild Invite / Meet when swapping adapters
- Ship fake nearby adults when Supabase is on (that is a different product)

## Commerce (later, after the loop is real)

`FREE_LIMITS` / `COMMERCE_PLAN.freeMutualInvitesBeforeMembership` (default **20**) is the named slot. Count **completed mutual invites** only. Until then `demo_unlimited_entitlements_enabled` stays on.
