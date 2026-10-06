# Launch — what is left (you push)

**Product:** honest App Store 1.0. Real venues, confirm-by-tap, Apple + demo login, delete account. Invite/meet is still a **one-phone walkthrough**.  
**Not this release:** two-device invites, payments, Android, nationwide indoor completeness, ads.

Greater LA indoor is the launch metro. Outdoor OSM is already national. Do not wait on NM/NC/OH outdoor holes.

---

## Already done (do not redo)

| Item | State |
|------|--------|
| App `0.1.0` build **10**, bundle `app.goodten.ios` | In repo (`app.config.js`) |
| Sign in with Apple + Anonymous | On identifier + Supabase |
| Privacy / Support | https://goodten.app/privacy · https://goodten.app/support |
| Delete account RPC | `0011_delete_own_account.sql` |
| Nearby RPCs + no directory dump | `0010` |
| RLS on owned public tables | `0012` (PostGIS `spatial_ref_sys` mail is a false positive) |
| US OSM playgrounds | Loaded (missing NM/NC/OH only) |
| US OSM indoor chains | `us_osm_indoor_01/02` |
| Greater LA indoor operator | `la_indoor_operator.sql` — **87** rows after pass 2 |

---

## You run (order)

### 1. SQL — unnamed tot-lot streets in MA + TX (no IPA)

Here in another city currently shows **Playground** + state. Paste these three files, in order, then kill / reopen Here:

1. Open https://supabase.com/dashboard/project/rofffyyytsuikpukrvmh/sql/new  
2. GitHub (logged in) → **⋯ → Download** → paste. Do not use `raw.githubusercontent.com`.  
   - [us_osm_street_locators_ma.sql](https://github.com/xsshuangxu/bench/blob/cursor/unnamed-playground-labels-860f/supabase/seeds/us_osm_street_locators_ma.sql)  
   - [us_osm_street_locators_tx_01.sql](https://github.com/xsshuangxu/bench/blob/cursor/unnamed-playground-labels-860f/supabase/seeds/us_osm_street_locators_tx_01.sql)  
   - [us_osm_street_locators_tx_02.sql](https://github.com/xsshuangxu/bench/blob/cursor/unnamed-playground-labels-860f/supabase/seeds/us_osm_street_locators_tx_02.sql)  

Only rows still titled `Playground` change. Cards become `Playground · {street}`. Area may still be the state if OSM has no city.

### 2. Confirm delete RPC (if you have not)

```sql
select exists(select 1 from pg_proc where proname = 'delete_own_account') as has_delete;
```

Expect `true`. If false, paste `supabase/migrations/0011_delete_own_account.sql`.

### 3. Phone binary

If TestFlight already has **0.1.0 (10)** with Delete account, skip the build.  
If testers are still on **(9)**:

```bash
npx eas-cli build -p ios --profile preview
npx eas-cli submit -p ios --profile preview --latest
```

### 4. App Store Connect — version 1.0

https://appstoreconnect.apple.com/apps/6812895347

- Subtitle: `10 min while they play` (ZH draft: `场边十分钟正事`)  
- Screenshots (6.7"): Welcome → Here list → I’m here quiet → Invite (demo) → Meet  
- Description + Review notes: copy from `docs/APP_STORE.md`  
- Age rating 17+ / adult meetups  
- Attach build **10** (not 9)  
- Export compliance: standard encryption only  
- **Add for Review**

Do **not** claim automatic GPS check-in, live two-phone invites, or “all 50 states complete.”

### 5. Cloudflare (once)

- **Email Routing:** `hello@goodten.app` → your inbox (Support page already lists it).  
- **Pages:** set production branch to `main` so `site/` follows the default branch (it may still be on `cursor/launch-nearby-apple-860f`).

### 6. Spot-check on a phone (before Submit)

- Sign in with Apple  
- Demo login  
- Here nearby in a listed LA indoor room — the room is on the list  
- I’m here → honest empty  
- Me → Delete account  
- Demo invite walkthrough  

---

## After the store is up (not blockers)

- Do not buy ads until you have stood in the rooms you will send people to.  
- Next indoor hole: operator SQL, same as this pass. Still no Google Places, no user pin-drop.  
- Two-device invite stays a later adapter (`docs/MATCHING-LOOP.md`).
