#!/usr/bin/env python3
"""Build US playground SQL from Geofabrik per-state OSM PBF files.

Ops only. Does not call Overpass from the app.
Insert-only SQL: ON CONFLICT (public_id) DO NOTHING.
"""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import time
from collections import Counter
from pathlib import Path

import osmium

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from venue_display_names import rewrite_osm_name, street_title  # noqa: E402

DL = Path("/tmp/geofabrik-us")
OUT_DIR = ROOT / "data" / "venues"
SQL_PATH = ROOT / "supabase" / "seeds" / "us_osm_playgrounds.sql"


def public_id_for(osm_id: str) -> str:
    return "osm-" + hashlib.sha1(osm_id.encode()).hexdigest()[:12]


def keep_playground(tags: dict[str, str]) -> str | None:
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


def display_name(tags: dict[str, str]) -> str:
    osm_name = (tags.get("name") or "").strip()
    if osm_name:
        return rewrite_osm_name(osm_name)
    street = (tags.get("addr:street") or "").strip()
    if street:
        return street_title(street)
    return "Playground"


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
UA = "GoodTen-venue-seed/0.1 (https://goodten.app/support)"

STATES: list[tuple[str, str]] = [
    ("AL", "alabama"),
    ("AK", "alaska"),
    ("AZ", "arizona"),
    ("AR", "arkansas"),
    ("CA", "california"),
    ("CO", "colorado"),
    ("CT", "connecticut"),
    ("DE", "delaware"),
    ("DC", "district-of-columbia"),
    ("FL", "florida"),
    ("GA", "georgia"),
    ("HI", "hawaii"),
    ("ID", "idaho"),
    ("IL", "illinois"),
    ("IN", "indiana"),
    ("IA", "iowa"),
    ("KS", "kansas"),
    ("KY", "kentucky"),
    ("LA", "louisiana"),
    ("ME", "maine"),
    ("MD", "maryland"),
    ("MA", "massachusetts"),
    ("MI", "michigan"),
    ("MN", "minnesota"),
    ("MS", "mississippi"),
    ("MO", "missouri"),
    ("MT", "montana"),
    ("NE", "nebraska"),
    ("NV", "nevada"),
    ("NH", "new-hampshire"),
    ("NJ", "new-jersey"),
    ("NM", "new-mexico"),
    ("NY", "new-york"),
    ("NC", "north-carolina"),
    ("ND", "north-dakota"),
    ("OH", "ohio"),
    ("OK", "oklahoma"),
    ("OR", "oregon"),
    ("PA", "pennsylvania"),
    ("RI", "rhode-island"),
    ("SC", "south-carolina"),
    ("SD", "south-dakota"),
    ("TN", "tennessee"),
    ("TX", "texas"),
    ("UT", "utah"),
    ("VT", "vermont"),
    ("VA", "virginia"),
    ("WA", "washington"),
    ("WV", "west-virginia"),
    ("WI", "wisconsin"),
    ("WY", "wyoming"),
]


def download_pbf(slug: str, dest: Path) -> None:
    if dest.exists() and dest.stat().st_size > 1000:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    url = f"https://download.geofabrik.de/north-america/us/{slug}/{slug}-latest.osm.pbf"
    tmp = dest.with_suffix(".part")
    r = subprocess.run(
        [
            "curl",
            "-fL",
            "-A",
            UA,
            "--retry",
            "6",
            "--retry-all-errors",
            "--retry-delay",
            "8",
            "--max-time",
            "900",
            "-o",
            str(tmp),
            url,
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    if r.returncode != 0 or not tmp.exists() or tmp.stat().st_size < 1000:
        raise RuntimeError(f"download {slug} failed: {r.stderr[-200:]}")
    tmp.replace(dest)


def tags_dict(tags: osmium.osm.TagList) -> dict[str, str]:
    return {t.k: t.v for t in tags}


class PlayHandler(osmium.SimpleHandler):
    def __init__(self, state: str) -> None:
        super().__init__()
        self.state = state
        self.rows: list[dict] = []
        self.skipped: Counter[str] = Counter()

    def _accept(self, osm_id: str, tags: dict[str, str], lat: float, lon: float) -> None:
        reason = keep_playground(tags)
        if reason:
            self.skipped[reason] += 1
            return
        city = (tags.get("addr:city") or "").strip()
        area = f"{city}, {self.state}" if city else self.state
        self.rows.append(
            {
                "id": public_id_for(osm_id),
                "osmId": osm_id,
                "name": display_name(tags),
                "areaLabel": area,
                "venueType": "public_playground",
                "checkinRadiusM": 250,
                "lat": round(lat, 6),
                "lon": round(lon, 6),
                "source": "openstreetmap",
                "sourceLicense": "ODbL",
            }
        )

    def node(self, n: osmium.osm.Node) -> None:
        tags = tags_dict(n.tags)
        if tags.get("leisure") != "playground":
            return
        try:
            self._accept(f"node/{n.id}", tags, n.location.lat, n.location.lon)
        except Exception:
            self.skipped["nocoords"] += 1

    def way(self, w: osmium.osm.Way) -> None:
        tags = tags_dict(w.tags)
        if tags.get("leisure") != "playground":
            return
        try:
            lats = [nd.lat for nd in w.nodes]
            lons = [nd.lon for nd in w.nodes]
        except Exception:
            self.skipped["nocoords"] += 1
            return
        if not lats:
            self.skipped["nocoords"] += 1
            return
        self._accept(f"way/{w.id}", tags, sum(lats) / len(lats), sum(lons) / len(lons))


def main() -> None:
    DL.mkdir(parents=True, exist_ok=True)
    seen: set[str] = set()
    venues: list[dict] = []
    skipped: Counter[str] = Counter()
    failed: list[str] = []

    for abbr, slug in STATES:
        dest = DL / f"{slug}.osm.pbf"
        print("state", abbr, slug, flush=True)
        try:
            download_pbf(slug, dest)
            handler = PlayHandler(abbr)
            handler.apply_file(str(dest), locations=True)
        except Exception as err:
            print("fail", abbr, err, flush=True)
            failed.append(abbr)
            continue
        skipped.update(handler.skipped)
        added = 0
        for row in handler.rows:
            if row["osmId"] in seen:
                skipped["dup"] += 1
                continue
            seen.add(row["osmId"])
            venues.append(row)
            added += 1
        print("  +", added, "total", len(venues), flush=True)

    venues.sort(key=lambda v: (v["areaLabel"], v["name"], v["lat"]))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    meta = {
        "market": {"id": "us-osm", "label": "United States OSM playgrounds"},
        "fetchedAt": time.strftime("%Y-%m-%d"),
        "attribution": "© OpenStreetMap contributors (ODbL) via Geofabrik",
        "count": len(venues),
        "failedStates": failed,
        "notes": [
            "Public OSM playgrounds from Geofabrik state extracts.",
            "SQL is insert-only so IE-West street-enriched titles are not overwritten.",
        ],
    }
    (OUT_DIR / "us-osm.server.json").write_text(
        json.dumps({**meta, "venues": venues}, indent=2) + "\n"
    )
    write_sql(venues)
    print("venues", len(venues), "skipped", dict(skipped), "failed", failed)


if __name__ == "__main__":
    main()
