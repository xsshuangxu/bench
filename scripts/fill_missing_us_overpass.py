#!/usr/bin/env python3
"""Fill NM / NC / OH playgrounds via Overpass (Geofabrik PBF 503)."""

from __future__ import annotations

import importlib.util
import json
import subprocess
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SQL_DIR = ROOT / "supabase" / "seeds"

_spec = importlib.util.spec_from_file_location(
    "usfetch", ROOT / "scripts" / "fetch-osm-venues-us.py"
)
us = importlib.util.module_from_spec(_spec)
assert _spec.loader
_spec.loader.exec_module(us)

WANT = {"NM", "NC", "OH"}
ROWS_PER_PART = 3200
BATCH = 80
MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]


def write_parts(venues: list[dict], start: int) -> None:
    part = start
    for i in range(0, len(venues), ROWS_PER_PART):
        chunk = venues[i : i + ROWS_PER_PART]
        path = SQL_DIR / f"us_osm_playgrounds_{part:02d}.sql"
        lines = [
            f"-- US OSM playgrounds part {part} (NM/NC/OH Overpass fill)",
            "-- Insert-only: IE-West names stay.",
            "begin;",
        ]
        batch: list[str] = []
        for v in chunk:
            loc = f"ST_SetSRID(ST_MakePoint({v['lon']}, {v['lat']}), 4326)::geography"
            batch.append(
                f"({us.sql_quote(v['id'])}, {us.sql_quote(v['name'])}, "
                f"{us.sql_quote(v.get('venueType', 'public_playground'))}, "
                f"{us.sql_quote(v['areaLabel'])}, {loc}, {int(v.get('checkinRadiusM') or 250)})"
            )
            if len(batch) >= BATCH:
                lines.append(
                    "insert into public.venues "
                    "(public_id, name, venue_type, area_label, location, checkin_radius_m) values\n"
                    + ",\n".join(batch)
                    + "\n on conflict (public_id) do nothing;"
                )
                batch = []
        if batch:
            lines.append(
                "insert into public.venues "
                "(public_id, name, venue_type, area_label, location, checkin_radius_m) values\n"
                + ",\n".join(batch)
                + "\n on conflict (public_id) do nothing;"
            )
        lines.append("commit;")
        path.write_text("\n".join(lines) + "\n")
        print("wrote", path.name, "rows", len(chunk), flush=True)
        part += 1


def overpass_indoor(state: str, s: float, w: float, n: float, e: float) -> list[dict]:
    q = (
        f"[out:json][timeout:60];("
        f'nwr["leisure"="sports_centre"]["sport"="trampoline"]({s},{w},{n},{e});'
        f'nwr["leisure"="trampoline_park"]({s},{w},{n},{e});'
        f'nwr["name"~"Sky Zone|Urban Air|Pump It Up|Get Air|Kids Empire|Big Air|Rockin.? Jump",i]({s},{w},{n},{e});'
        f");out center tags;"
    )
    dest = us.CACHE / f"indoor-{state}.raw.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    for url in MIRRORS:
        r = subprocess.run(
            [
                "curl",
                "-sS",
                "-A",
                "GoodTen-venue-seed/0.1 (https://goodten.app/support)",
                "--max-time",
                "70",
                "-G",
                url,
                "--data-urlencode",
                f"data={q}",
                "-o",
                str(dest),
                "-w",
                "%{http_code}",
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        if (r.stdout or "").strip() == "200":
            try:
                return json.loads(dest.read_text()).get("elements", [])
            except json.JSONDecodeError:
                continue
        time.sleep(2)
    return []


def write_indoor(venues: list[dict]) -> None:
    if not venues:
        print("no indoor rows", flush=True)
        return
    path = SQL_DIR / "us_osm_indoor_03.sql"
    lines = [
        "-- US OSM indoor play / trampoline part 03 (NM/NC/OH Overpass fill)",
        "-- Insert-only. Does not replace 01/02.",
        "begin;",
    ]
    batch: list[str] = []
    for v in venues:
        batch.append(
            f"({us.sql_quote(v['id'])}, {us.sql_quote(v['name'])}, "
            f"{us.sql_quote(v.get('venueType', 'indoor_play_center'))}, "
            f"{us.sql_quote(v['areaLabel'])}, "
            f"ST_SetSRID(ST_MakePoint({v['lon']}, {v['lat']}), 4326)::geography, 200)"
        )
        if len(batch) >= 80:
            lines.append(
                "insert into public.venues "
                "(public_id, name, venue_type, area_label, location, checkin_radius_m) values\n"
                + ",\n".join(batch)
                + "\n on conflict (public_id) do nothing;"
            )
            batch = []
    if batch:
        lines.append(
            "insert into public.venues "
            "(public_id, name, venue_type, area_label, location, checkin_radius_m) values\n"
            + ",\n".join(batch)
            + "\n on conflict (public_id) do nothing;"
        )
    lines.append("commit;")
    path.write_text("\n".join(lines) + "\n")
    print("wrote", path.name, "rows", len(venues), flush=True)


def main() -> None:
    tiles = [t for t in us.TILES if t[0].split("-", 1)[0] in WANT]
    print("tiles", len(tiles), flush=True)
    us.CACHE.mkdir(parents=True, exist_ok=True)
    seen: set[str] = set()
    venues: list[dict] = []
    failed: list[str] = []
    for i, (label, s, w, n, e) in enumerate(tiles, start=1):
        try:
            els = us.fetch_tile(label, s, w, n, e)
        except RuntimeError as err:
            print("fail", label, err, flush=True)
            failed.append(label)
            continue
        region = label.split("-", 1)[0]
        for el in els:
            key = f"{el.get('type')}/{el.get('id')}"
            if key in seen:
                continue
            row = us.to_venue(el, region)
            if not row:
                continue
            seen.add(key)
            venues.append(row)
        if i % 10 == 0:
            print(f"progress {i}/{len(tiles)} venues {len(venues)}", flush=True)
        time.sleep(0.35)
    venues.sort(key=lambda v: (v["areaLabel"], v["name"], v["lat"]))
    write_parts(venues, 44)

    indoor: list[dict] = []
    seen_in: set[str] = set()
    for abbr, s, w, n, e in us.REGIONS:
        if abbr not in WANT:
            continue
        print("indoor", abbr, flush=True)
        for el in overpass_indoor(abbr, s, w, n, e):
            row = us.to_venue(el, abbr)
            # indoor-tagged playgrounds were dropped by keep_playground; accept named anyway
            if not row:
                tags = el.get("tags") or {}
                lat, lon = us.coords(el)
                if lat is None or lon is None:
                    continue
                name = (tags.get("name") or "").strip() or "Indoor play"
                osm_id = f"{el.get('type')}/{el.get('id')}"
                row = {
                    "id": us.public_id_for(osm_id),
                    "osmId": osm_id,
                    "name": name,
                    "areaLabel": us.area_label(tags, abbr),
                    "venueType": "trampoline_park"
                    if "tramp" in name.lower() or tags.get("sport") == "trampoline"
                    else "indoor_play_center",
                    "lat": round(float(lat), 6),
                    "lon": round(float(lon), 6),
                }
            if row["osmId"] in seen_in:
                continue
            seen_in.add(row["osmId"])
            indoor.append(row)
        time.sleep(1)
    write_indoor(indoor)
    print("playgrounds", len(venues), "indoor", len(indoor), "failed", failed)


if __name__ == "__main__":
    main()
