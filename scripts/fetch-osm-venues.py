#!/usr/bin/env python3
"""Fetch OSM playgrounds for Inland Empire West (Eastvale · Ontario · Norco).

Writes:
  data/venues/ie-west.client.json  — UI-safe (no coordinates)
  data/venues/ie-west.server.json  — includes lat/lon for PostGIS seeding

Requires network. Uses a public Overpass mirror.
"""

from __future__ import annotations

import hashlib
import json
import math
import re
import subprocess
import time
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "data" / "venues"
OVERPASS = "https://maps.mail.ru/osm/tools/overpass/api/interpreter"

# south, west, north, east — LA metro / IE west start market
BBOX = (33.88, -117.72, 34.12, -117.48)
CITIES = {
    "Eastvale": (33.9767, -117.5640),
    "Ontario": (34.0633, -117.6509),
    "Norco": (33.9311, -117.5487),
}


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


def main() -> None:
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
            pname = park[0]
            display = (
                pname
                if re.search(r"play|tot lot|playground", pname, re.I)
                else f"{pname} Playground"
            )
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

    counts: dict[tuple[str, str], int] = defaultdict(int)
    for v in dedup:
        counts[(v["city"], v["name"].lower())] += 1
    seen: dict[tuple[str, str], int] = defaultdict(int)
    for v in dedup:
        key = (v["city"], v["name"].lower())
        if counts[key] > 1:
            seen[key] += 1
            v["name"] = f"{v['name']} ({seen[key]})"
            park = nearest_park(v["_lat"], v["_lon"])
            if park:
                v["areaLabel"] = f"{v['city']} · {park[0]}"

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
        "notes": [
            "Playgrounds from OSM leisure=playground; names enriched from nearest named leisure=park.",
            "Coordinates are server-only for nearby/check-in — never peer pins.",
            "McDonald's PlayPlace / private / indoor tagged sites excluded.",
        ],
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
        }
        for v in dedup
    ]
    server = []
    for v in dedup:
        row = {k: v[k] for k in v if not k.startswith("_")}
        row["lat"] = v["_lat"]
        row["lon"] = v["_lon"]
        server.append(row)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "ie-west.client.json").write_text(
        json.dumps({**meta, "venues": client}, indent=2) + "\n"
    )
    (OUT_DIR / "ie-west.server.json").write_text(
        json.dumps({**meta, "venues": server}, indent=2) + "\n"
    )
    print("skipped", dict(skipped))
    print("wrote", len(client), "venues", dict(Counter(v["city"] for v in dedup)))


if __name__ == "__main__":
    main()
