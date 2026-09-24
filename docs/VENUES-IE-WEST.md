# Venue coverage — Inland Empire West (first market)

**Market:** Eastvale · Ontario · Norco (Los Angeles metro / Inland Empire, CA)  
**Goal:** Real playground inventory + coarse confirm. Precise coordinates are **server-only** for nearby / check-in radius — never peer map pins.

## What’s in the repo now

| Artifact | Purpose |
|----------|---------|
| `data/venues/ie-west.client.json` | UI list (~185 sites): name + coarse `areaLabel` + city — **no lat/lon** |
| `data/venues/ie-west.server.json` | Same rows + lat/lon + `checkinRadiusM` for PostGIS |
| `supabase/seeds/ie_west_venues.sql` | Insert/upsert into `public.venues` |
| `scripts/fetch-osm-venues.py` | Re-fetch from OSM Overpass + park-name enrichment |
| `lib/mockData.ts` | App loads client seed; demo peers on a few named hubs |

### Coverage snapshot (this fetch)

- **Source:** OpenStreetMap `leisure=playground` (ODbL). Keep OSM `name` or nearest named `leisure=park` when present.  
- **Unnamed sites stay in the list** (they are real tot-lots). Display name comes from Nominatim nearest **road / neighbourhood** (e.g. `Homecoming Circle Playground`) instead of `Eastvale Playground (10)`.  
- **Counts (approx):** Eastvale ~53 · Ontario ~94 · Norco ~38  
- **Excluded:** `access=private/no`, indoor-tagged, McDonald’s PlayPlace  

This is **not** 100% of every HOA tot-lot in the three cities — it is the public OSM layer for the bbox, which is the right first coverage layer without BD.

## How “accurate location” works (target)

1. Device foreground location (When In Use, first Here visit) → `nearby_venues` RPC (`ST_DWithin`)  
2. Here shows **nearby ranked** venues from that set (or the full list if denied / out of range)  
3. User taps **I’m here** (confirm) — still required  
4. Presence binds to `venue_id`; peers never see your coordinates  

Schema already has `location geography` + `checkin_radius_m` (`supabase/migrations/0001_init.sql`).

## Refresh seeds

```bash
python3 scripts/fetch-osm-venues.py              # full Overpass refetch
python3 scripts/fetch-osm-venues.py --enrich-json  # street labels for unnamed rows; rewrites SQL
# Then run supabase/seeds/ie_west_venues.sql in the SQL editor (upsert by public_id).
# Phone: kill/reopen GoodTen — no EAS rebuild.
```

## Next engineering (after this seed)

1. Create Supabase project → run migrations + `ie_west_venues.sql` (see `docs/SUPABASE-VENUES.md`)  
2. Set `EXPO_PUBLIC_SUPABASE_*` and ship **one** build that fetches venues at runtime  
3. API: `nearby_venues` RPC + `expo-location` ranking (this binary)  
4. Expand bbox / cities with `npm run venues:fetch:ie-west` then re-seed SQL — **no app rebuild** once runtime fetch is live  

## Attribution

© OpenStreetMap contributors — [ODbL](https://www.openstreetmap.org/copyright).
