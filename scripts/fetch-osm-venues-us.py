#!/usr/bin/env python3
"""Fetch OSM leisure=playground for the United States (tiled).

Does not replace IE-West enriched rows: generated SQL uses
  ON CONFLICT (public_id) DO NOTHING.

Runtime app path is unchanged: nearby_venues / search_venues in 25 km.
This script is ops-only. Overpass is never called from the iOS app.

Writes:
  data/venues/us-osm.server.json
  supabase/seeds/us_osm_playgrounds.sql
"""

from __future__ import annotations

import hashlib
import json
import math
import subprocess
import sys
import time
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from venue_display_names import rewrite_osm_name, street_title  # noqa: E402

OUT_DIR = ROOT / "data" / "venues"
CACHE = OUT_DIR / "us-osm-cache"
SQL_PATH = ROOT / "supabase" / "seeds" / "us_osm_playgrounds.sql"
MIRRORS = [
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

# south, west, north, east — split large states so Overpass does not 504.
# Coverage: 50 states + DC + Puerto Rico.
TILES: list[tuple[str, float, float, float, float]] = [
    ("AL", 30.2, -88.5, 35.1, -84.8),
    ("AR", 33.0, -94.7, 36.6, -89.6),
    ("AZ-S", 31.3, -115.0, 34.3, -109.0),
    ("AZ-N", 34.3, -115.0, 37.1, -109.0),
    ("CA-S", 32.5, -121.0, 35.0, -114.1),
    ("CA-C", 35.0, -123.0, 37.8, -117.5),
    ("CA-N", 37.8, -124.5, 42.1, -119.9),
    ("CO", 36.9, -109.1, 41.1, -102.0),
    ("CT", 40.9, -73.8, 42.1, -71.7),
    ("DC", 38.79, -77.13, 39.01, -76.90),
    ("DE", 38.4, -75.8, 39.9, -74.9),
    ("FL-S", 24.5, -82.5, 27.6, -79.9),
    ("FL-N", 27.6, -87.7, 31.1, -79.9),
    ("GA", 30.3, -85.7, 35.1, -80.7),
    ("IA", 40.3, -96.7, 43.6, -90.1),
    ("ID", 41.9, -117.3, 49.1, -111.0),
    ("IL", 36.9, -91.6, 42.6, -87.4),
    ("IN", 37.7, -88.2, 41.8, -84.7),
    ("KS", 36.9, -102.1, 40.1, -94.5),
    ("KY", 36.4, -89.6, 39.2, -81.9),
    ("LA", 28.9, -94.1, 33.1, -88.7),
    ("MA", 41.2, -73.6, 42.9, -69.8),
    ("MD", 37.8, -79.5, 39.8, -75.0),
    ("ME", 43.0, -71.2, 47.5, -66.8),
    ("MI-S", 41.6, -87.3, 44.2, -82.3),
    ("MI-N", 44.2, -90.5, 48.4, -82.3),
    ("MN", 43.4, -97.3, 49.4, -89.4),
    ("MO", 35.9, -95.8, 40.7, -89.0),
    ("MS", 30.1, -91.7, 35.1, -88.0),
    ("MT", 44.3, -116.1, 49.1, -104.0),
    ("NC", 33.7, -84.4, 36.7, -75.4),
    ("ND", 45.8, -104.1, 49.1, -96.5),
    ("NE", 39.9, -104.1, 43.1, -95.3),
    ("NH", 42.6, -72.6, 45.4, -70.5),
    ("NJ", 38.8, -75.6, 41.4, -73.8),
    ("NM", 31.3, -109.1, 37.1, -103.0),
    ("NV", 35.0, -120.1, 42.1, -114.0),
    ("NY-S", 40.4, -74.9, 42.0, -71.8),
    ("NY-N", 42.0, -79.8, 45.1, -73.2),
    ("OH", 38.4, -84.9, 42.0, -80.5),
    ("OK", 33.6, -103.1, 37.1, -94.4),
    ("OR", 41.9, -124.7, 46.3, -116.4),
    ("PA", 39.7, -80.6, 42.3, -74.6),
    ("RI", 41.1, -71.9, 42.1, -71.1),
    ("SC", 32.0, -83.4, 35.3, -78.5),
    ("SD", 42.4, -104.1, 46.0, -96.4),
    ("TN", 34.9, -90.4, 36.7, -81.6),
    ("TX-S", 25.8, -100.1, 30.2, -93.4),
    ("TX-C", 30.2, -106.7, 32.8, -93.4),
    ("TX-N", 32.8, -106.7, 36.6, -93.4),
    ("UT", 36.9, -114.1, 42.1, -109.0),
    ("VA", 36.5, -83.7, 39.5, -75.2),
    ("VT", 42.7, -73.5, 45.1, -71.4),
    ("WA", 45.5, -124.8, 49.1, -116.9),
    ("WI", 42.4, -92.9, 47.1, -86.2),
    ("WV", 37.1, -82.7, 40.7, -77.6),
    ("WY", 40.9, -111.1, 45.1, -104.0),
    ("AK-S", 51.2, -180.0, 61.5, -129.9),
    ("AK-N", 61.5, -169.0, 71.5, -140.9),
    ("HI", 18.8, -160.4, 22.4, -154.7),
    ("PR", 17.8, -67.3, 18.6, -65.2),
]


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def public_id_for(osm_id: str) -> str:
    return "osm-" + hashlib.sha1(osm_id.encode()).hexdigest()[:12]


def overpass(query: str, dest: Path, timeout_s: int = 120) -> list[dict]:
    dest.parent.mkdir(parents=True, exist_ok=True)
    last_err = "no attempt"
    for url in MIRRORS:
        r = subprocess.run(
            [
                "curl",
                "-sS",
                "--max-time",
                str(timeout_s),
                "-G",
                url,
                "--data-urlencode",
                f"data={query}",
                "-o",
                str(dest),
                "-w",
                "%{http_code}",
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        code = (r.stdout or "").strip()
        if code == "200":
            try:
                return json.loads(dest.read_text()).get("elements", [])
            except json.JSONDecodeError as err:
                last_err = f"bad json {err}"
                continue
        last_err = f"HTTP {code} {url}"
        time.sleep(2)
    raise RuntimeError(last_err)


def fetch_tile(label: str, s: float, w: float, n: float, e: float) -> list[dict]:
    cache = CACHE / f"{label}.json"
    if cache.exists() and cache.stat().st_size > 20:
        try:
            return json.loads(cache.read_text()).get("elements", [])
        except json.JSONDecodeError:
            pass
    q = (
        f"[out:json][timeout:90];"
        f"("
        f'node["leisure"="playground"]({s},{w},{n},{e});'
        f'way["leisure"="playground"]({s},{w},{n},{e});'
        f");"
        f"out center tags;"
    )
    els = overpass(q, CACHE / f"{label}.raw.json")
    cache.write_text(json.dumps({"elements": els}))
    time.sleep(1.2)
    return els


def coords(el: dict) -> tuple[float | None, float | None]:
    if el.get("type") == "node":
        return el.get("lat"), el.get("lon")
    c = el.get("center") or {}
    return c.get("lat"), c.get("lon")


def keep_playground(tags: dict) -> str | None:
    if tags.get("leisure") != "playground":
        return "not_playground"
    if tags.get("access") in ("private", "no"):
        return "private"
    blob = f"{tags.get('brand', '')} {tags.get('name', '')}".lower()
    if "mcdonald" in blob or "playplace" in blob:
        return "mcdonalds"
    if tags.get("indoor") == "yes":
        return "indoor"
    return None


def area_label(tags: dict, region: str) -> str:
    city = (tags.get("addr:city") or tags.get("is_in:city") or "").strip()
    state = region.split("-", 1)[0]
    if city and state:
        return f"{city}, {state}"
    if city:
        return city
    return state


def display_name(tags: dict) -> str:
    osm_name = (tags.get("name") or "").strip()
    if osm_name:
        return rewrite_osm_name(osm_name)
    street = (tags.get("addr:street") or "").strip()
    if street:
        return street_title(street)
    return "Playground"


def to_venue(el: dict, region: str) -> dict | None:
    tags = el.get("tags") or {}
    if keep_playground(tags):
        return None
    lat, lon = coords(el)
    if lat is None or lon is None:
        return None
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return None
    osm_id = f"{el['type']}/{el['id']}"
    return {
        "id": public_id_for(osm_id),
        "osmId": osm_id,
        "name": display_name(tags),
        "areaLabel": area_label(tags, region),
        "venueType": "public_playground",
        "checkinRadiusM": 250,
        "lat": round(float(lat), 6),
        "lon": round(float(lon), 6),
        "source": "openstreetmap",
        "sourceLicense": "ODbL",
    }


def sql_quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def write_sql(venues: list[dict]) -> None:
    lines = [
        "-- US OSM leisure=playground. Insert-only: IE-West enriched names stay.",
        "-- Nearby ranking is unchanged (GIST + ST_DWithin + limit 80, 25 km client).",
        "begin;",
    ]
    batch: list[str] = []

    def flush() -> None:
        nonlocal batch
        if not batch:
            return
        lines.append(
            "insert into public.venues "
            "(public_id, name, venue_type, area_label, location, checkin_radius_m) values\n"
            + ",\n".join(batch)
            + "\n on conflict (public_id) do nothing;"
        )
        batch = []

    for v in venues:
        loc = f"ST_SetSRID(ST_MakePoint({v['lon']}, {v['lat']}), 4326)::geography"
        batch.append(
            f"({sql_quote(v['id'])}, {sql_quote(v['name'])}, "
            f"{sql_quote(v.get('venueType', 'public_playground'))}, "
            f"{sql_quote(v['areaLabel'])}, {loc}, {int(v.get('checkinRadiusM') or 250)})"
        )
        if len(batch) >= 80:
            flush()
    flush()
    lines.append("commit;")
    SQL_PATH.write_text("\n".join(lines) + "\n")


def main() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    skipped: Counter[str] = Counter()
    seen: set[str] = set()
    venues: list[dict] = []
    failed: list[str] = []

    for label, s, w, n, e in TILES:
        print("tile", label, flush=True)
        try:
            els = fetch_tile(label, s, w, n, e)
        except RuntimeError as err:
            print("fail", label, err, flush=True)
            failed.append(label)
            continue
        region = label.split("-", 1)[0]
        for el in els:
            key = f"{el.get('type')}/{el.get('id')}"
            if key in seen:
                skipped["dup"] += 1
                continue
            reason = keep_playground(el.get("tags") or {})
            if reason:
                skipped[reason] += 1
                continue
            row = to_venue(el, region)
            if not row:
                skipped["nocoords"] += 1
                continue
            seen.add(key)
            venues.append(row)

    venues.sort(key=lambda v: (v["areaLabel"], v["name"], v["lat"]))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    meta = {
        "market": {"id": "us-osm", "label": "United States OSM playgrounds"},
        "fetchedAt": time.strftime("%Y-%m-%d"),
        "attribution": "© OpenStreetMap contributors (ODbL)",
        "count": len(venues),
        "failedTiles": failed,
        "notes": [
            "Public OSM playgrounds only. Private / McDonald's / indoor-tagged skipped.",
            "SQL is insert-only so IE-West street-enriched titles are not overwritten.",
            "Street locators from nearby named roads are a later pass (docs/BACKLOG.md).",
        ],
    }
    (OUT_DIR / "us-osm.server.json").write_text(
        json.dumps({**meta, "venues": venues}, indent=2) + "\n"
    )
    write_sql(venues)
    print("venues", len(venues), "skipped", dict(skipped), "failed", failed)


if __name__ == "__main__":
    main()
