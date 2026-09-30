# Supabase venues (runtime — no rebuild for inventory changes)

## Why not rebuild every time?

TestFlight ships a **native binary**. Bundled JS/JSON only updates when you `eas build` (or later EAS Update/OTA).  
**Venue inventory must live in Supabase**, not in the IPA. After the app contains the fetch code **once**, adding Eastvale parks is a SQL seed — open the app and pull.

| Change type | Needs new native build? |
|-------------|-------------------------|
| Add/edit venues in DB | **No** |
| Nearby ranking SQL / RPC | **No** (server) |
| First wire-up of Supabase client in the app | **Yes, once** |
| New native permission / SDK bump | Yes |

## One-time setup (you)

1. Create a Supabase project (free tier OK).  
2. SQL editor: run `supabase/migrations/0001_init.sql` then `0002_venues_public_read.sql` (then `0003`–`0007` if this is a new project).  
3. SQL editor: run `supabase/seeds/ie_west_venues.sql` then `ie_west_indoor.sql` (or `us_indoor_operator.sql` — includes Big Air Corona). Nationwide indoor OSM: `us_osm_indoor_*.sql` after the outdoor playground parts.  
   Already-live projects: run any missing `0003`–`0012`. **`0012` is the current paste** (advisor RLS email). `0010` already revoked the directory dump.  
4. Project Settings → API: copy **Project URL** + **anon public** key.  
5. Put them in EAS secrets / local `.env`:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

6. **One** `eas build` + submit so the phone binary includes `lib/venues.ts`.  
7. After that: change venues in Supabase → kill/reopen app (or pull-to-refresh later) → list updates. **No Mac rebuild.**

## App behavior

- Each phone gets its **own 25 km pool**. Matching is the same `venue_id` at that pad — not a national list. Client also drops any row whose `distance_m` is outside that circle.
- `loadVenues()` does **not** select `venues_directory`. A New York phone must not download Texas. Runtime list = `nearby_venues` / `search_venues`.  
- `nearby_venues(lat, lon, radius_m)` (migration `0003`, offsets in `0005`) ranks by PostGIS; returns metadata + rounded meters + east/north offsets only. Here shows **`{n} m away`** and a local pad sketch — measured from this phone, not a guessed landmark.  
- `0010_search_venues.sql`: `search_venues` is the same nearby circle + name/area match, limit 20. It also **revokes** anon select on `venues_directory` and drops the metadata-wide RLS policy.  
- `0012_rls_public_tables.sql`: ENABLE RLS on **owned** public tables; skip PostGIS catalog (`spatial_ref_sys` is a known false-positive mail). Revokes anon/authenticated table CRUD. Does **not** change nearby RPCs.  
- If URL/key missing → bundled IE-West seed JSON (dev / web only). Configured Supabase starts from an empty pool until the phone has a fix.  
- Coordinates stay on `venues.location` — never peer pins. The client does not select `location` today (meters + east/north only). A later native satellite picker may send **nearby public playground** WGS84 to the confirming device only — still never to peers, still never a user-created pin.
- `0006` / `0007`: `report_missing_play` is an ops queue (coverage-gap CTA only). Duplicate drops within 80 m / 24 h collapse. It does **not** create a public venue.
- `0008_nearby_venue_pins.sql`: public playground lat/lon to the confirming device for MapKit. Never to peers. Never a user-created pin.
- `0009_missing_play_ops.sql`: ops-only view `missing_play_ops` (lat/lon + Apple Maps link + `status`). **Table Editor / SQL Editor only — never the iOS app.** Mark `pending` → `added` / `rejected` after you verify. Does not auto-create a venue.
- `0004_presence_live.sql`: `open_here_presence` / `adults_at_venue` after I’m here. Enable **Authentication → Anonymous** so two TestFlight devices can see each other before Sign in with Apple.

## Local web / Expo Go (no TestFlight)

```bash
cp .env.example .env   # fill Supabase values
npm run web
```

Faster loop than EAS while iterating UI.

## Live project — only this SQL left

Paste and run `supabase/migrations/0012_rls_public_tables.sql` if you want leftover table grants revoked. The CRITICAL advisor email (`rls_disabled_in_public`) is almost always PostGIS `spatial_ref_sys`: EPSG codes, owned by `supabase_admin`, SQL Editor cannot `ENABLE RLS` on it. App tables already had RLS. Nearby RPCs stay granted; anon still cannot dump `venues` / `venues_directory`. Do not move the PostGIS extension.

SQL Editor: https://supabase.com/dashboard/project/rofffyyytsuikpukrvmh/sql/new

After it succeeds: app tables `rls_enabled = true` and `anon_* = false`. `spatial_ref_sys` may stay `rls_enabled = false` and `postgis_catalog = true` — ignore that mail. No IPA.

## US OSM (after 0010)

`supabase/seeds/us_osm_playgrounds.sql` — insert-only nationwide playgrounds. Does not overwrite IE-West names. No IPA. See `docs/VENUES-US.md`.
