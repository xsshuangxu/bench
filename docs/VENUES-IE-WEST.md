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
| `scripts/enrich-osm-locators.py` | OSM map extracts → cross-street / park / on-site amenity, or skip |
| `data/venues/ie-west.locators.json` | Per-site OSM way ids + meters for every feature we kept or skipped |
| `lib/mockData.ts` | App loads client seed; demo peers on a few named hubs |

### Coverage snapshot (this fetch)

- **Source:** OSM `leisure=playground` (ODbL). Official / park names stay as the card title.  
- Unnamed tot-lots stay in the list. Street-only titles use **`Playground · {street}`**, or **`Playground · {street} & {cross}`** when OSM has a second named road within 100 m.  
- On-site **pool / court / named park** appear on the card **only** when that OSM object is tagged and inside a tight meter gate. Private backyard pools are never used. Evidence: `data/venues/ie-west.locators.json`.  
- Indoor / trampoline chains: `supabase/seeds/ie_west_indoor.sql` (Sky Zone, Kids Empire, LOL Kids Club, Get Air, iPlayology). No cafés.  
- **Counts:** ~185 outdoor + 5 indoor. Eastvale · Ontario · Norco plus nearby RC / Corona.  
- **Excluded:** `access=private/no`, McDonald’s PlayPlace.

This is **not** 100% of every HOA tot-lot in the three cities — it is the public OSM layer for the bbox, which is the right first coverage layer without BD.

## How “accurate location” works (target)

1. Device foreground location (When In Use, first Here visit) → `nearby_venues` RPC (`ST_DWithin`)  
2. Here ranks by **meters from this phone**, keeps those meters even when searching, and sketches pads within ~500 m (relative east/north — no WGS84 to the client)  
3. User taps **I’m here** (confirm) — still required; GPS cannot auto-pick two pads 40 m apart  
4. Presence binds to `venue_id`; peers never see your coordinates or the sketch  
5. **Satellite (IPA 8 native; JS can OTA first):** Apple Maps hybrid of **listed** pads only (`nearby_venue_pins`). Tap a pin = I’m here. Users never drop a GPS point that becomes a venue. New HOA empty states stay honest and rare — ops + OSM fill them, not the person standing there.

Schema already has `location geography` + `checkin_radius_m` (`supabase/migrations/0001_init.sql`).

## Refresh seeds

```bash
python3 scripts/fetch-osm-venues.py
python3 scripts/rewrite-display-names.py
python3 scripts/enrich-osm-locators.py   # OSM map extracts; skip if a tag is missing
python3 scripts/test_osm_locators.py
# Then run supabase/seeds/ie_west_venues.sql and ie_west_indoor.sql (upsert by public_id).
# Phone: kill/reopen GoodTen — no EAS rebuild.
```

## Next engineering (after this seed)

1. Create Supabase project → run migrations + `ie_west_venues.sql` (see `docs/SUPABASE-VENUES.md`)  
2. Set `EXPO_PUBLIC_SUPABASE_*` and ship **one** build that fetches venues at runtime  
3. API: `nearby_venues` RPC + `expo-location` ranking (this binary)  
4. Expand bbox / cities with `npm run venues:fetch:ie-west` then re-seed SQL — **no app rebuild** once runtime fetch is live  

## Attribution

© OpenStreetMap contributors — [ODbL](https://www.openstreetmap.org/copyright).
