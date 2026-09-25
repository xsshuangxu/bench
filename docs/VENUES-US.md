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
| Client `keepLocalPool` | drops any row beyond 25 km |
| Overpass | ops laptop only — **not** called from the app |

Adding tens of thousands of rows grows the table. Each open of Here still returns at most 80 nearby pads. A New York phone still cannot see Texas.

## What this seed is

- OSM `leisure=playground` (ODbL)
- Skip private / no access, McDonald’s PlayPlace, `indoor=yes`
- Official / park OSM names stay; street-like OSM names become `Playground · {street}`
- Unnamed tot-lots stay listed as `Playground` (or `Playground · {addr:street}` when OSM already has the street). They are **not** dropped.
- Area label is `addr:city` + state when tagged; otherwise the state abbreviation

## What you run

Paste these **in order** in the GoodTen Supabase **SQL Editor**. Each file is ~2.4 MB so it fits the editor.

1. [`us_osm_playgrounds_01.sql`](https://github.com/xsshuangxu/bench/blob/main/supabase/seeds/us_osm_playgrounds_01.sql)
2. [`us_osm_playgrounds_02.sql`](https://github.com/xsshuangxu/bench/blob/main/supabase/seeds/us_osm_playgrounds_02.sql)
3. [`us_osm_playgrounds_03.sql`](https://github.com/xsshuangxu/bench/blob/main/supabase/seeds/us_osm_playgrounds_03.sql)
4. [`us_osm_playgrounds_04.sql`](https://github.com/xsshuangxu/bench/blob/main/supabase/seeds/us_osm_playgrounds_04.sql)
5. [`us_osm_playgrounds_05.sql`](https://github.com/xsshuangxu/bench/blob/main/supabase/seeds/us_osm_playgrounds_05.sql)
6. [`us_osm_playgrounds_06.sql`](https://github.com/xsshuangxu/bench/blob/main/supabase/seeds/us_osm_playgrounds_06.sql)
7. [`us_osm_playgrounds_07.sql`](https://github.com/xsshuangxu/bench/blob/main/supabase/seeds/us_osm_playgrounds_07.sql)
8. [`us_osm_playgrounds_08.sql`](https://github.com/xsshuangxu/bench/blob/main/supabase/seeds/us_osm_playgrounds_08.sql)
9. [`us_osm_playgrounds_09.sql`](https://github.com/xsshuangxu/bench/blob/main/supabase/seeds/us_osm_playgrounds_09.sql)

**~150,083** public OSM playgrounds. Insert-only. Do **not** re-run `ie_west_venues.sql`.

This drop is missing **New Mexico, North Carolina, Ohio** (Geofabrik download failed). Those three come in a follow-up file.

No new IPA. Kill / reopen Here after the nine files succeed.

## Refresh later

```bash
npm run venues:import:us
```

Tiles cache under `data/venues/us-osm-cache/` (gitignored). Delete a tile file to refetch that box.

© OpenStreetMap contributors — [ODbL](https://www.openstreetmap.org/copyright).
