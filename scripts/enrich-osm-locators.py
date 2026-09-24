#!/usr/bin/env python3
"""Attach OSM-verified locators to unnamed tot-lots.

Fetches a ~150m OSM map extract per unnamed playground. Writes names / area
labels only when a named road, named park, or on-site amenity is actually tagged.
Private backyard pools are never used. Evidence: data/venues/ie-west.locators.json
"""

from __future__ import annotations

import json
import math
import subprocess
import time
from collections import Counter
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))

from osm_locators import (
    CROSS_MAX_M,
    PARK_MAX_M,
    PITCH_MAX_M,
    PLAY_PREFIX,
    POOL_MAX_M,
    POOL_MIN_AREA_M2,
    display_area,
    display_name,
    parse_osm_xml,
    pick_locator,
    primary_street,
    write_playground_sql,
)

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "data" / "venues"
SQL_PATH = ROOT / "supabase" / "seeds" / "ie_west_venues.sql"
CACHE = Path("/tmp/osm-locator-cache")
OSM_MAP = "https://api.openstreetmap.org/api/0.6/map"
UA = "GoodTenLocatorAudit/1.0 (https://github.com/xsshuangxu/bench)"
BBOX_M = 150


def curl_map(bbox: str, dest: Path) -> str:
    dest.parent.mkdir(parents=True, exist_ok=True)
    r = subprocess.run(
        [
            "curl",
            "-sS",
            "--max-time",
            "40",
            "-A",
            UA,
            "-o",
            str(dest),
            "-w",
            "%{http_code}",
            f"{OSM_MAP}?bbox={bbox}",
        ],
        capture_output=True,
        text=True,
    )
    return (r.stdout or "").strip()


def bbox_for(lat: float, lon: float, meters: float = BBOX_M) -> str:
    dlat = meters / 111320.0
    dlon = meters / (111320.0 * math.cos(math.radians(lat)))
    return f"{lon - dlon:.7f},{lat - dlat:.7f},{lon + dlon:.7f},{lat + dlat:.7f}"


def fetch_ways(vid: str, lat: float, lon: float) -> tuple[list, bool]:
    dest = CACHE / f"{vid}.xml"
    if dest.exists() and dest.stat().st_size > 200:
        return parse_osm_xml(dest), True
    bbox = bbox_for(lat, lon)
    last = ""
    for attempt in range(4):
        code = curl_map(bbox, dest)
        last = code
        if code == "200" and dest.exists() and dest.stat().st_size > 200:
            return parse_osm_xml(dest), False
        wait = 2 ** attempt
        print(f"  retry {vid} HTTP {code} sleep {wait}s")
        time.sleep(wait)
    raise RuntimeError(f"OSM map fetch failed for {vid}: HTTP {last}")


def main() -> None:
    payload = json.loads((OUT_DIR / "ie-west.server.json").read_text())
    venues = payload["venues"]
    unnamed = [v for v in venues if v["name"].startswith(PLAY_PREFIX)]
    evidence: list[dict] = []
    changed = 0
    with_cross = 0
    with_park = 0
    with_amenity = 0
    failed = 0

    print(f"unnamed tot-lots {len(unnamed)}")
    for i, v in enumerate(unnamed, 1):
        street = primary_street(v["name"])
        if not street:
            continue
        print(f"[{i}/{len(unnamed)}] {v['id']} {street}")
        try:
            ways, cached = fetch_ways(v["id"], v["lat"], v["lon"])
        except RuntimeError as err:
            print(" ", err)
            failed += 1
            time.sleep(0.8)
            continue
        locator = pick_locator(v["lat"], v["lon"], street, ways)
        new_name = display_name(street, locator)
        new_area = display_area(v.get("city") or "", street, locator, v.get("areaLabel") or "")
        row = {
            "id": v["id"],
            "osmId": v.get("osmId"),
            "lat": v["lat"],
            "lon": v["lon"],
            "primaryStreet": street,
            "before": {"name": v["name"], "areaLabel": v.get("areaLabel")},
            "after": {"name": new_name, "areaLabel": new_area},
            **locator,
        }
        evidence.append(row)
        if locator.get("crossStreet"):
            with_cross += 1
        if locator.get("namedPark"):
            with_park += 1
        if locator.get("amenities"):
            with_amenity += 1
        if new_name != v["name"] or new_area != v.get("areaLabel"):
            v["name"] = new_name
            v["areaLabel"] = new_area
            changed += 1
        if not cached:
            time.sleep(0.75)

    notes = payload.get("notes") or []
    locator_note = (
        "Unnamed tot-lots may add an OSM-named cross-street, named park, or on-site "
        "pool/court only when that object is tagged and within a tight meter gate. "
        "Private pools and untagged backyard basins are never used."
    )
    if locator_note not in notes:
        notes.append(locator_note)
    payload["notes"] = notes
    payload["venues"] = venues

    client = []
    for v in venues:
        client.append(
            {
                k: v[k]
                for k in ("id", "name", "areaLabel", "venueType", "openUntil", "adultsPresent", "city")
                if k in v
            }
        )
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "ie-west.server.json").write_text(json.dumps(payload, indent=2) + "\n")
    (OUT_DIR / "ie-west.client.json").write_text(
        json.dumps({**payload, "venues": client}, indent=2) + "\n"
    )
    (OUT_DIR / "ie-west.locators.json").write_text(
        json.dumps(
            {
                "rules": {
                    "crossStreetMaxM": CROSS_MAX_M,
                    "namedParkMaxM": PARK_MAX_M,
                    "poolMaxM": POOL_MAX_M,
                    "pitchMaxM": PITCH_MAX_M,
                    "privateAccessExcluded": True,
                    "untaggedPoolMinAreaM2": POOL_MIN_AREA_M2,
                    "source": "OpenStreetMap map API extracts",
                },
                "summary": {
                    "unnamed": len(unnamed),
                    "changed": changed,
                    "withCrossStreet": with_cross,
                    "withNamedPark": with_park,
                    "withAmenity": with_amenity,
                    "fetchFailed": failed,
                },
                "venues": evidence,
            },
            indent=2,
        )
        + "\n"
    )
    write_playground_sql(venues, SQL_PATH)
    print(
        "changed",
        changed,
        "cross",
        with_cross,
        "park",
        with_park,
        "amenity",
        with_amenity,
        "failed",
        failed,
        dict(Counter(v.get("city") for v in venues)),
    )


if __name__ == "__main__":
    main()
