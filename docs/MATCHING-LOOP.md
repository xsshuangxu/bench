# Matching loop — north star

**End state:** two adults already at the same play venue, open on overlapping topics they are willing to discuss *now*, invite → accept → meet face-to-face for ~10 minutes, then keep in touch only if both say yes. If that loop feels valuable, later: a free run of mutual invites, then a membership.

Everything else (maps, OSM, Apple, delete account, Android) exists to serve this loop. Do not grow a second product around it.

## Launch vs later (no rewrite)

| Step | Launch (allowed mock) | Next real adapter | Keep / do not rebuild |
|------|------------------------|-------------------|------------------------|
| Same venue | Live `nearby_venues` + I’m here | Same RPCs | Here screen |
| See who’s open | Live `adults_at_venue` (or honest empty) | Same | Here people list |
| Tip topics + invite | `LocalMatchingService.draftInvite` (this phone auto-accepts) | `send_invite` RPC | Invite screen |
| Other person accepts | Simulated | Their phone: `accept_invite` | Connections |
| 10-minute meet | Local session | `start_meet` | Meet / feedback screens |
| Keep in touch | One tap writes a local contact | `request_keep_in_touch` only if **both** yes | Feedback copy |
| Charge | Flag off; do not count auto-accepts | Count **completed mutual invites** then membership | `EntitlementService` |

Screens stay. Swap the adapter. Tables for the real path are already in `supabase/migrations/0001_init.sql`. RPC names are locked in `src/services/matching.ts` → `MATCHING_RPC`.

## Do not

- Count local auto-accepts toward a “20 free invites” quota
- Put payments, feeds, or titles on the Here card
- Rebuild Invite / Meet when the server lands
- Ship fake nearby adults when Supabase is on (that is a different product)

## Commerce (later, after the loop is real)

`FREE_LIMITS` / `COMMERCE_PLAN.freeMutualInvitesBeforeMembership` (default **20**) is the named slot. Enforce only after `send_invite` / `accept_invite` are live. Until then `demo_unlimited_entitlements_enabled` stays on.
