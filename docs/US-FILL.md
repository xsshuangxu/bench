# US fill — what OSM can complete (and what it cannot)

**Fillable without Google Places / pin-drop:** national outdoor `leisure=playground`, OSM-tagged indoor/trampoline chains, street names on unnamed tot-lots when a named road is within 100 m, SF city labels so search is not empty.

**Not fillable this way:** independent indoor rooms OSM never named. Those stay operator SQL metro by metro (LA 87 is the only dense pass). Ads still wait on indoor density in the metro you spend on.

Here never downloads the national table (25 km, limit 80).

---

## Live project is empty in a new city until you load SQL

San Francisco nearby returning **0** with location on means `us_osm_playgrounds_01`–`_43` are almost certainly **not** in `rofffyyytsuikpukrvmh`. The seed files exist in git. SQL Editor rejects a 2.4 MB paste, so the 43 parts have to go through **psql**.

You already ran: IE indoor, LA indoor 87, OSM indoor 01/02 (if you pasted them), MA/TX streets, `0013` invites.

---

## You run (once, on a machine with `psql`)

Do **not** paste `DATABASE_URL` in chat.

1. Supabase → Project Settings → Database → Connection string → **URI, Session mode**  
2. From this repo (`main` after this PR, or branch `cursor/us-fill-launch-860f`):

```bash
export DATABASE_URL='postgresql://postgres....@db.rofffyyytsuikpukrvmh.supabase.co:5432/postgres'
chmod +x scripts/load-us-fill.sh
./scripts/load-us-fill.sh
```

Expect `all_active` on the order of **150k+**. `sf_city_pads` about **150–170**. Then kill / reopen Here at home — satellite map returns when a listed pad is within 1200 m.

SQL Editor fallback (slow): GitHub logged in → each `us_osm_playgrounds_01.sql` … `_43.sql` (then `_44+` if present) → **⋯ → Download** → paste. Do not use `raw.githubusercontent.com`.

---

## This PR adds

| Layer | File | Notes |
|-------|------|--------|
| SF search | `0014_sf_labels_search.sql` | Relabel city bbox; 「旧金山」 → san francisco |
| One-shot load | `scripts/load-us-fill.sh` | playgrounds 01–43 + indoor + LA + streets + 0014 |
| Geofabrik URL | nested `/us/{slug}/{slug}-latest.osm.pbf` | old flat URL 301/404 |
| Street script | all 50 + DC slugs | MA/TX SQL already in repo; other states when Geofabrik serves PBFs |

NM / NC / OH outdoor SQL is **not** in this PR. Geofabrik PBF returned 503/404 and Overpass tiles timed out from this machine. Re-run `python3 scripts/fill_missing_us_overpass.py` or `python3 scripts/fill_missing_us_states.py` when the mirrors answer. Until then those three states stay holes.

---

## After load — still you for App Store

---

## After load — still you for App Store

Two-phone Accept at the same listed pad, screenshots, Connect paste in `docs/SUBMIT.md`. Inventory load does not replace that.
