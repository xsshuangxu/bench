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

- **Source:** OpenStreetMap `leisure=playground` (ODbL), names enriched from nearest named `leisure=park` when OSM playground has no name  
- **Counts (approx):** Eastvale ~53 · Ontario ~94 · Norco ~38  
- **Excluded:** `access=private/no`, indoor-tagged, McDonald’s PlayPlace  
- **Gap:** Many OSM playgrounds are unnamed; ~half still show as `City Playground (n)` until OSM/park data improves or we add city open-data overlays  

This is **not** 100% of every HOA tot-lot in the three cities — it is the public OSM layer for the bbox, which is the right first coverage layer without BD.

## How “accurate location” works (target)

1. Device foreground location (when wired) → server `ST_DWithin` against `venues.location`  
2. Here shows **nearby ranked** venues from that set  
3. User taps **I’m here** (confirm) — still required  
4. Presence binds to `venue_id`; peers never see your coordinates  

Schema already has `location geography` + `checkin_radius_m` (`supabase/migrations/0001_init.sql`).

## Refresh seeds

```bash
python3 scripts/fetch-osm-venues.py
# then regenerate SQL if needed (script can be extended) or re-run the python block in CI later
```

## Next engineering (after this seed)

1. Supabase project + apply migration + run `ie_west_venues.sql`  
2. API: `GET /venues/nearby?lat=&lon=`  
3. App: `expo-location` + replace full list with nearby + search fallback  
4. Expand bbox / cities (Chino, Corona, Rancho Cucamonga, …) with the same script  

## Attribution

© OpenStreetMap contributors — [ODbL](https://www.openstreetmap.org/copyright).
