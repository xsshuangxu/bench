#!/usr/bin/env python3
"""Fetch OSM playgrounds for Inland Empire West (Eastvale · Ontario · Norco).

Writes:
  data/venues/ie-west.client.json  — UI-safe (no coordinates)
  data/venues/ie-west.server.json  — includes lat/lon for PostGIS seeding
  supabase/seeds/ie_west_venues.sql — upsert by public_id (runtime, no app rebuild)

Requires network. Playgrounds/parks: Overpass. Unnamed sites: Nominatim road.

Usage:
  python3 scripts/fetch-osm-venues.py              # full Overpass refetch
  python3 scripts/fetch-osm-venues.py --enrich-json  # rename generic rows in existing JSON
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
import subprocess
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "data" / "venues"
SQL_PATH = ROOT / "supabase" / "seeds" / "ie_west_venues.sql"
OVERPASS = "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
NOMINATIM = "https://nominatim.openstreetmap.org/reverse"
USER_AGENT = "GoodTenVenueEnrich/1.0 (https://github.com/xsshuangxu/bench)"

# south, west, north, east — LA metro / IE west start market
BBOX = (33.88, -117.72, 34.12, -117.48)
CITIES = {
    "Eastvale": (33.9767, -117.5640),
    "Ontario": (34.0633, -117.6509),
    "Norco": (33.9311, -117.5487),
}
GENERIC_NAME_RE = re.compile(
    r"^(Eastvale|Ontario|Norco) Playground(?: \(\d+\))?$",
    re.I,
)


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def nearest_city(lat: float, lon: float) -> tuple[str, float]:
    best_name = "Ontario"
    best_d = 1e18
    for name, (clat, clon) in CITIES.items():
        d = haversine_m(lat, lon, clat, clon)
        if d < best_d:
            best_d = d
            best_name = name
    return best_name, best_d


def coords(el: dict) -> tuple[float | None, float | None]:
    if el.get("type") == "node":
        return el.get("lat"), el.get("lon")
    c = el.get("center") or {}
    return c.get("lat"), c.get("lon")


def overpass(query: str, dest: Path) -> list[dict]:
    r = subprocess.run(
        [
            "curl",
            "-sS",
            "--max-time",
            "100",
            "-G",
            OVERPASS,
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
    if code != "200":
        raise RuntimeError(f"Overpass HTTP {code} for {dest}")
    return json.loads(dest.read_text()).get("elements", [])


def fetch_playgrounds() -> list[dict]:
    s, w, n, e = BBOX
    q = (
        f"[out:json][timeout:90];"
        f'(node["leisure"="playground"]({s},{w},{n},{e});'
        f'way["leisure"="playground"]({s},{w},{n},{e}););'
        f"out center tags;"
    )
    return overpass(q, Path("/tmp/osm-playgrounds-ie.json"))


def fetch_parks() -> list[dict]:
    # Split boxes to reduce 504s
    boxes = [
        (33.93, -117.70, 34.01, -117.55),
        (33.88, -117.60, 33.96, -117.50),
        (34.00, -117.72, 34.07, -117.63),
        (34.00, -117.63, 34.07, -117.55),
        (34.07, -117.72, 34.12, -117.63),
        (34.07, -117.63, 34.12, -117.55),
    ]
    seen: set[tuple[str, int]] = set()
    els: list[dict] = []
    for i, (s, w, n, e) in enumerate(boxes):
        q = (
            f"[out:json][timeout:60];"
            f'(way["leisure"="park"]({s},{w},{n},{e});'
            f'node["leisure"="park"]({s},{w},{n},{e}););'
            f"out center tags;"
        )
        try:
            chunk = overpass(q, Path(f"/tmp/osm-parks-{i}.json"))
        except RuntimeError as err:
            print("warn:", err)
            time.sleep(1)
            continue
        for el in chunk:
            key = (el["type"], el["id"])
            if key in seen:
                continue
            seen.add(key)
            els.append(el)
        time.sleep(1)
    return els


def park_display(park_name: str) -> str:
    if re.search(r"play|tot lot|playground", park_name, re.I):
        return park_name
    return f"{park_name} Playground"


def reverse_place(lat: float, lon: float) -> dict[str, str]:
    """Nominatim reverse: road / neighbourhood for unnamed playgrounds."""
    qs = f"lat={lat}&lon={lon}&format=jsonv2&zoom=18&addressdetails=1"
    req = urllib.request.Request(
        f"{NOMINATIM}?{qs}",
        headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
    )
    last_err: Exception | None = None
    for attempt in range(4):
        try:
            time.sleep(1.1 if attempt == 0 else 2.5)
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            addr = data.get("address") or {}
            out: dict[str, str] = {}
            for key in (
                "road",
                "residential",
                "pedestrian",
                "neighbourhood",
                "suburb",
                "hamlet",
            ):
                val = addr.get(key)
                if isinstance(val, str) and val.strip():
                    out[key] = val.strip()
            return out
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as err:
            last_err = err
            print("nominatim retry", attempt + 1, err)
    print("nominatim failed", lat, lon, last_err)
    return {}


def label_from_place(place: dict[str, str]) -> tuple[str | None, str | None]:
    road = place.get("road") or place.get("residential") or place.get("pedestrian")
    hood = place.get("neighbourhood") or place.get("suburb") or place.get("hamlet")
    return road, hood


def apply_unique_suffixes(venues: list[dict]) -> None:
    counts: dict[tuple[str, str], int] = defaultdict(int)
    for v in venues:
        counts[(v["city"], v["name"].lower())] += 1
    seen: dict[tuple[str, str], int] = defaultdict(int)
    for v in venues:
        key = (v["city"], v["name"].lower())
        if counts[key] <= 1:
            continue
        seen[key] += 1
        base = re.sub(r" \(\d+\)$", "", v["name"])
        v["name"] = f"{base} ({seen[key]})"


def enrich_generic_rows(venues: list[dict]) -> Counter[str]:
    """Replace 'Eastvale Playground (n)' with nearest street / neighbourhood."""
    stats: Counter[str] = Counter()
    for v in venues:
        if not GENERIC_NAME_RE.match(v["name"]):
            stats["kept_named"] += 1
            continue
        lat = v.get("lat", v.get("_lat"))
        lon = v.get("lon", v.get("_lon"))
        if lat is None or lon is None:
            stats["nocoords"] += 1
            continue
        place = reverse_place(float(lat), float(lon))
        road, hood = label_from_place(place)
        city = v["city"]
        if road:
            v["name"] = f"{road} Playground"
            bits = [city]
            if hood and hood.lower() not in road.lower() and hood != city:
                bits.append(hood)
            bits.append(road)
            v["areaLabel"] = " · ".join(bits)
            stats["street"] += 1
        elif hood:
            v["name"] = f"{hood} Playground"
            v["areaLabel"] = f"{city} · {hood}"
            stats["hood"] += 1
        else:
            stats["still_generic"] += 1
    apply_unique_suffixes(venues)
    return stats


def sql_quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def write_sql(venues: list[dict]) -> None:
    lines = [
        "-- Seed: Inland Empire West playgrounds (OSM / ODbL)",
        "-- Server-only coordinates for PostGIS. Do not expose as peer pins.",
        "-- Upsert by public_id so display names can refresh without an app rebuild.",
        "-- Run after 0001_init.sql + 0002_venues_public_read.sql",
        "begin;",
    ]
    for v in venues:
        lat = v.get("lat", v.get("_lat"))
        lon = v.get("lon", v.get("_lon"))
        radius = int(v.get("checkinRadiusM") or v.get("checkin_radius_m") or 250)
        loc = f"ST_SetSRID(ST_MakePoint({lon}, {lat}), 4326)::geography"
        lines.append(
            "insert into public.venues (public_id, name, venue_type, area_label, location, checkin_radius_m) values ("
            f"{sql_quote(v['id'])}, {sql_quote(v['name'])}, {sql_quote(v.get('venueType', 'public_playground'))}, "
            f"{sql_quote(v['areaLabel'])}, {loc}, {radius}"
            ") on conflict (public_id) do update set name=excluded.name, area_label=excluded.area_label, "
            "location=excluded.location, checkin_radius_m=excluded.checkin_radius_m, is_active=true;"
        )
    lines.append("commit;")
    SQL_PATH.parent.mkdir(parents=True, exist_ok=True)
    SQL_PATH.write_text("\n".join(lines) + "\n")


def write_json(venues: list[dict], extra_notes: list[str] | None = None) -> None:
    notes = [
        "Playgrounds from OSM leisure=playground; OSM/park names kept when present.",
        "Unnamed sites labeled from Nominatim nearest road / neighbourhood (still the same OSM node).",
        "Coordinates are server-only for nearby/check-in — never peer pins.",
        "McDonald's PlayPlace / private / indoor tagged sites excluded.",
    ]
    if extra_notes:
        notes.extend(extra_notes)
    meta = {
        "market": {
            "id": "us-ca-ie-west",
            "label": "Inland Empire West",
            "cities": ["Eastvale", "Ontario", "Norco"],
            "region": "Los Angeles metro / Inland Empire, CA",
            "bbox": list(BBOX),
        },
        "fetchedAt": time.strftime("%Y-%m-%d"),
        "attribution": "© OpenStreetMap contributors (ODbL)",
        "notes": notes,
    }
    client = [
        {
            k: v[k]
            for k in (
                "id",
                "name",
                "areaLabel",
                "venueType",
                "openUntil",
                "adultsPresent",
                "city",
            )
            if k in v
        }
        for v in venues
    ]
    server = []
    for v in venues:
        row = {k: v[k] for k in v if not str(k).startswith("_")}
        if "lat" not in row and "_lat" in v:
            row["lat"] = v["_lat"]
        if "lon" not in row and "_lon" in v:
            row["lon"] = v["_lon"]
        server.append(row)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "ie-west.client.json").write_text(
        json.dumps({**meta, "venues": client}, indent=2) + "\n"
    )
    (OUT_DIR / "ie-west.server.json").write_text(
        json.dumps({**meta, "venues": server}, indent=2) + "\n"
    )
    write_sql(server)
    print("wrote", len(client), "venues", dict(Counter(v["city"] for v in venues)))
    print("sql", SQL_PATH)


def fetch_full() -> None:
    play = fetch_playgrounds()
    parks = fetch_parks()
    park_pts: list[tuple[float, float, str]] = []
    for el in parks:
        tags = el.get("tags") or {}
        name = tags.get("name")
        lat, lon = coords(el)
        if not name or lat is None or lon is None:
            continue
        park_pts.append((lat, lon, name))

    def nearest_park(lat: float, lon: float, max_m: float = 350.0):
        best = None
        best_d = 1e18
        for plat, plon, name in park_pts:
            d = haversine_m(lat, lon, plat, plon)
            if d < best_d:
                best_d = d
                best = (name, d)
        if best and best[1] <= max_m:
            return best
        return None

    venues: list[dict] = []
    skipped: Counter[str] = Counter()
    for el in play:
        tags = el.get("tags") or {}
        if tags.get("leisure") != "playground":
            skipped["not_playground"] += 1
            continue
        if tags.get("access") in ("private", "no"):
            skipped["private"] += 1
            continue
        blob = f"{tags.get('brand', '')} {tags.get('name', '')}".lower()
        if "mcdonald" in blob or "playplace" in blob:
            skipped["mcdonalds"] += 1
            continue
        if tags.get("indoor") == "yes":
            skipped["indoor"] += 1
            continue
        lat, lon = coords(el)
        if lat is None or lon is None:
            skipped["nocoords"] += 1
            continue
        city, dist = nearest_city(lat, lon)
        if dist > 14000:
            skipped["far"] += 1
            continue

        osm_id = f"{el['type']}/{el['id']}"
        public_id = "osm-" + hashlib.sha1(osm_id.encode()).hexdigest()[:12]
        osm_name = tags.get("name")
        park = nearest_park(lat, lon)
        if osm_name:
            display = osm_name
        elif park:
            display = park_display(park[0])
        else:
            display = f"{city} Playground"

        area_bits = [city]
        if park and park[0] not in display:
            area_bits.append(park[0])
        area_label = " · ".join(area_bits)

        venues.append(
            {
                "id": public_id,
                "osmId": osm_id,
                "name": display,
                "areaLabel": area_label,
                "venueType": "public_playground",
                "city": city,
                "checkinRadiusM": 250,
                "_lat": round(lat, 6),
                "_lon": round(lon, 6),
                "lat": round(lat, 6),
                "lon": round(lon, 6),
                "source": "openstreetmap",
                "sourceLicense": "ODbL",
                "openUntil": "18:00",
                "adultsPresent": 0,
            }
        )

    venues.sort(key=lambda v: (v["city"], v["name"], v["_lat"]))
    dedup: list[dict] = []
    for v in venues:
        if any(
            x["city"] == v["city"]
            and x["name"].lower() == v["name"].lower()
            and haversine_m(x["_lat"], x["_lon"], v["_lat"], v["_lon"]) < 80
            for x in dedup
        ):
            continue
        if any(haversine_m(x["_lat"], x["_lon"], v["_lat"], v["_lon"]) < 40 for x in dedup):
            continue
        dedup.append(v)

    apply_unique_suffixes(dedup)
    stats = enrich_generic_rows(dedup)
    print("skipped", dict(skipped))
    print("enrich", dict(stats))
    write_json(dedup)


def enrich_existing_json() -> None:
    path = OUT_DIR / "ie-west.server.json"
    payload = json.loads(path.read_text())
    venues: list[dict] = payload["venues"]
    stats = enrich_generic_rows(venues)
    venues.sort(key=lambda v: (v.get("city", ""), v["name"], v.get("lat", 0)))
    print("enrich", dict(stats))
    write_json(venues)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--enrich-json",
        action="store_true",
        help="Rename generic City Playground (n) rows in existing JSON via Nominatim",
    )
    args = parser.parse_args()
    if args.enrich_json:
        enrich_existing_json()
    else:
        fetch_full()


if __name__ == "__main__":
    main()
