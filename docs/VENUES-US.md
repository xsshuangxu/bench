# US OSM playground inventory

**Status:** Seed SQL for all 50 states + DC + Puerto Rico.  
**Does not replace IE-West.** Inserts use `ON CONFLICT (public_id) DO NOTHING`, so Eastvale street-enriched titles stay.

## Why this does not crash Here

The iPhone never downloads the national table.

| Guard | What it does |
|-------|----------------|
| `venues_location_idx` GIST | `ST_DWithin` stays an index lookup, not a full scan |
| `nearby_venues` | 25 km default, **limit 80** |
| `search_venues` | same circle, **limit 20**, 2+ character query |
| `0010` | anon cannot `SELECT` `venues_directory` |
| `0012` | RLS on owned public tables; skip PostGIS `spatial_ref_sys` (false-positive mail). Anon cannot CRUD app tables — only nearby RPCs |
| Client `keepLocalPool` | drops any row beyond 25 km |
| Overpass | ops laptop only — **not** called from the app |

Adding tens of thousands of rows grows the table. Each open of Here still returns at most 80 nearby pads. A New York phone still cannot see Texas.

## What this seed is

- OSM `leisure=playground` (ODbL)
- Skip private / no access, McDonald’s PlayPlace, `indoor=yes` (indoor / trampoline is a **second** layer — see `us_indoor_operator.sql`)
- Official / park OSM names stay; street-like OSM names become `Playground · {street}`
- Unnamed tot-lots stay listed as `Playground` (or `Playground · {addr:street}` when OSM already has the street). They are **not** dropped.
- Area label is `addr:city` + state when tagged; otherwise the state abbreviation. San Francisco tot-lots were mostly `CA`, so searching the city name looked empty — `0014_sf_labels_search.sql` relabels the city bbox and maps 「旧金山」 to `san francisco`.

## What you run

The SQL Editor rejects a 2.4 MB query (`Query is too large`). Use a **direct database connection** on your computer (recommended), or the smaller `us_osm_playgrounds_01.sql` … `_43.sql` parts (~480 KB each).

**Recommended — one pass with `psql`**

1. Clone or pull `main` (after this PR merges).  
2. Supabase → **Project Settings → Database → Connection string** → URI, **Session** mode. Put your database password in.  
3. Do not paste that URI in chat.

```bash
export DATABASE_URL='postgresql://postgres....@db.<project>.supabase.co:5432/postgres'
chmod +x scripts/load-us-osm.sh
./scripts/load-us-osm.sh
```

**SQL Editor fallback:** run `_01` through `_43` in order from  
https://github.com/xsshuangxu/bench/tree/main/supabase/seeds  
Open the file on GitHub (logged in) → **⋯ → Download** → paste. Do not use `raw.githubusercontent.com`.

**~150,083** rows in `_01`–`_43`. Insert-only. Do **not** re-run `ie_west_venues.sql`.  
NM / NC / OH still missing until Geofabrik/Overpass succeed (`scripts/fill_missing_us_overpass.py`).  
One-shot load of what is in git: `scripts/load-us-fill.sh` (`docs/US-FILL.md`). No new IPA. Kill / reopen Here after load.

## Street locators (unnamed tot-lots)

US first pass left pads without `name` / `addr:street` as **Playground** + state. Here then shows three identical cards. Same 100 m OSM named-road gate as IE-West: `Playground · {street}` or `{street} & {cross}`. Does not invent streets. SQL only updates rows still titled `Playground`.

| State | File | Rows |
|-------|------|------|
| MA | `us_osm_street_locators_ma.sql` | 2,291 |
| TX | `us_osm_street_locators_tx_01.sql` then `_02.sql` | 7,966 |

SQL Editor: GitHub (logged in) → **⋯ → Download** → paste. Do not use `raw.githubusercontent.com`. Kill / reopen Here.

Other states later: add the Geofabrik slug in `scripts/enrich-us-street-locators.py` and run `npm run venues:enrich:us-streets -- XX`.

## Indoor / trampoline (second layer)

The national playground dump skips `indoor=yes` and will not show Big Air / Sky Zone unless OSM tagged them as an outdoor playground. Many commercial parks are not in OSM at all.

1. **Operator SQL:** `supabase/seeds/us_indoor_operator.sql` — named parks we verified (Big Air Corona + the IE indoor five). Upsert by `public_id`. Paste in the SQL Editor.  
2. **OSM extract (nationwide, 679 rows):** `us_osm_indoor_01.sql` + `_02.sql` — nodes + building ways that are named trampoline parks / known indoor-play chains (Sky Zone, Urban Air, Get Air, Big Air, Kids Empire, Pump It Up, …). Insert-only. 50 states + DC.  
3. **Load:** SQL Editor — open each file on GitHub (logged in) → **⋯ → Download** → paste. Do not use `raw.githubusercontent.com`. Or `./scripts/load-us-indoor.sh` with `DATABASE_URL`.  
4. **Refresh extract:** `python3 scripts/extract-osm-indoor-play.py` against `/tmp/geofabrik-us/*.osm.pbf`.  
5. **Still no:** Google Places, user “save my GPS”, cafés.

Holes stay operator SQL. **Before ads in a metro**, fill that metro’s independent indoor rooms the same way as Big Air Corona — do not wait for the visitor to report a miss.

**Greater LA (launch metro):** `supabase/seeds/la_indoor_operator.sql` — Ventura–AV–OC–IE basin, **87** rows after pass 2 (official Sky Zone holes + independents that failed first-pass Nominatim). Palmdale Rockin' Jump is the same plaza as Sky Zone Palmdale. Upsert. Paste in the SQL Editor. No IPA. Kill / reopen Here after load. Still no cafés, no Google Places. Pump It Up Van Nuys and Castle & Crown stay out until they have a real coordinate.

## Refresh later

```bash
npm run venues:import:us
```

Tiles cache under `data/venues/us-osm-cache/` (gitignored). Delete a tile file to refetch that box.

© OpenStreetMap contributors — [ODbL](https://www.openstreetmap.org/copyright).
