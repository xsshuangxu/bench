#!/usr/bin/env python3
"""Attach OSM-named streets to nationwide tot-lots still titled Playground.

First US import only used name / addr:street, so most unnamed pads show as
Playground + state. Same 100 m named-road gate as IE-West. Does not invent
streets. Does not overwrite a row that already has a real title.

Ops only. App still uses nearby_venues.
"""

from __future__ import annotations

import hashlib
import math
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from venue_display_names import street_title  # noqa: E402
from osm_locators import (  # noqa: E402
    CROSS_MAX_M,
    FALLBACK_HIGHWAY,
    PREFERRED_HIGHWAY,
    SKIP_HIGHWAY,
    pick_nearest_named_road,
    sql_quote as q,
)

try:
    import osmium
except ImportError as err:  # pragma: no cover
    raise SystemExit("pip install osmium  (needed only on the ops machine)") from err

DL = Path("/tmp/geofabrik-us")
SQL_DIR = ROOT / "supabase" / "seeds"
UA = "GoodTen-venue-seed/0.1 (https://goodten.app/support)"
CELL = 0.001  # ~110 m
NEAR_CELLS = 1
ROWS_PER_FILE = 2500
BATCH = 40

STATES: dict[str, str] = {
    "AL": "alabama",
    "AK": "alaska",
    "AZ": "arizona",
    "AR": "arkansas",
    "CA": "california",
    "CO": "colorado",
    "CT": "connecticut",
    "DE": "delaware",
    "DC": "district-of-columbia",
    "FL": "florida",
    "GA": "georgia",
    "HI": "hawaii",
    "ID": "idaho",
    "IL": "illinois",
    "IN": "indiana",
    "IA": "iowa",
    "KS": "kansas",
    "KY": "kentucky",
    "LA": "louisiana",
    "ME": "maine",
    "MD": "maryland",
    "MA": "massachusetts",
    "MI": "michigan",
    "MN": "minnesota",
    "MS": "mississippi",
    "MO": "missouri",
    "MT": "montana",
    "NE": "nebraska",
    "NV": "nevada",
    "NH": "new-hampshire",
    "NJ": "new-jersey",
    "NM": "new-mexico",
    "NY": "new-york",
    "NC": "north-carolina",
    "ND": "north-dakota",
    "OH": "ohio",
    "OK": "oklahoma",
    "OR": "oregon",
    "PA": "pennsylvania",
    "RI": "rhode-island",
    "SC": "south-carolina",
    "SD": "south-dakota",
    "TN": "tennessee",
    "TX": "texas",
    "UT": "utah",
    "VT": "vermont",
    "VA": "virginia",
    "WA": "washington",
    "WV": "west-virginia",
    "WI": "wisconsin",
    "WY": "wyoming",
}

BLANK_NAMES = {"", "playground", "play ground", "tot lot", "tot-lot"}


def public_id_for(osm_id: str) -> str:
    return "osm-" + hashlib.sha1(osm_id.encode()).hexdigest()[:12]


def keep_playground(tags: dict[str, str]) -> bool:
    if tags.get("leisure") != "playground":
        return False
    if tags.get("access") in ("private", "no"):
        return False
    blob = f"{tags.get('brand', '')} {tags.get('name', '')}".lower()
    if "mcdonald" in blob or "playplace" in blob:
        return False
    if tags.get("indoor") == "yes":
        return False
    return True


def is_unnamed(tags: dict[str, str]) -> bool:
    if (tags.get("addr:street") or "").strip():
        return False
    name = (tags.get("name") or "").strip().casefold()
    return name in BLANK_NAMES


def tags_dict(tags: osmium.osm.TagList) -> dict[str, str]:
    return {t.k: t.v for t in tags}


def cell_key(lat: float, lon: float) -> tuple[int, int]:
    return (int(math.floor(lat / CELL)), int(math.floor(lon / CELL)))


def download_pbf(slug: str, dest: Path) -> None:
    if dest.exists() and dest.stat().st_size > 1000:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    url = f"https://download.geofabrik.de/north-america/us/{slug}/{slug}-latest.osm.pbf"
    tmp = dest.with_suffix(".part")
    print("download", slug, flush=True)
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
        raise RuntimeError(f"download {slug} failed: {(r.stderr or '')[-240:]}")
    tmp.replace(dest)


class PlayHandler(osmium.SimpleHandler):
    def __init__(self) -> None:
        super().__init__()
        self.rows: list[dict] = []

    def _accept(self, osm_id: str, tags: dict[str, str], lat: float, lon: float) -> None:
        if not keep_playground(tags) or not is_unnamed(tags):
            return
        self.rows.append(
            {
                "id": public_id_for(osm_id),
                "lat": lat,
                "lon": lon,
                "city": (tags.get("addr:city") or "").strip(),
                "roads": [],
            }
        )

    def node(self, n: osmium.osm.Node) -> None:
        tags = tags_dict(n.tags)
        if tags.get("leisure") != "playground":
            return
        try:
            self._accept(f"node/{n.id}", tags, n.location.lat, n.location.lon)
        except Exception:
            return

    def way(self, w: osmium.osm.Way) -> None:
        tags = tags_dict(w.tags)
        if tags.get("leisure") != "playground":
            return
        try:
            lats = [nd.lat for nd in w.nodes]
            lons = [nd.lon for nd in w.nodes]
        except Exception:
            return
        if not lats:
            return
        self._accept(f"way/{w.id}", tags, sum(lats) / len(lats), sum(lons) / len(lons))


class RoadHandler(osmium.SimpleHandler):
    def __init__(self, grid: dict[tuple[int, int], list[dict]]) -> None:
        super().__init__()
        self.grid = grid

    def way(self, w: osmium.osm.Way) -> None:
        tags = tags_dict(w.tags)
        hw = tags.get("highway")
        name = (tags.get("name") or "").strip()
        if not hw or not name:
            return
        if hw in SKIP_HIGHWAY:
            return
        if hw not in PREFERRED_HIGHWAY and hw not in FALLBACK_HIGHWAY:
            return
        seen: set[int] = set()
        try:
            nodes = list(w.nodes)
        except Exception:
            return
        for nd in nodes:
            try:
                lat, lon = nd.lat, nd.lon
            except Exception:
                continue
            i, j = cell_key(lat, lon)
            for di in range(-NEAR_CELLS, NEAR_CELLS + 1):
                for dj in range(-NEAR_CELLS, NEAR_CELLS + 1):
                    for pad in self.grid.get((i + di, j + dj), ()):
                        idx = id(pad)
                        if idx in seen:
                            continue
                        dlat = (pad["lat"] - lat) * 111320.0
                        dlon = (pad["lon"] - lon) * 111320.0 * math.cos(math.radians(lat))
                        dist = math.hypot(dlat, dlon)
                        if dist > CROSS_MAX_M:
                            continue
                        seen.add(idx)
                        pad["roads"].append((dist, name, hw))


def attach_streets(pads: list[dict]) -> list[dict]:
    out: list[dict] = []
    for pad in pads:
        picked = pick_nearest_named_road(pad["roads"])
        if not picked:
            continue
        cross = (picked.get("crossStreet") or {}).get("name")
        name = street_title(picked["name"], cross)
        city = pad["city"]
        out.append(
            {
                "id": pad["id"],
                "name": name,
                "city": city,
            }
        )
    return out


def write_sql(state: str, rows: list[dict]) -> list[Path]:
    paths: list[Path] = []
    chunks = [rows[i : i + ROWS_PER_FILE] for i in range(0, len(rows), ROWS_PER_FILE)]
    for n, chunk in enumerate(chunks, 1):
        suffix = f"_{n:02d}" if len(chunks) > 1 else ""
        path = SQL_DIR / f"us_osm_street_locators_{state.lower()}{suffix}.sql"
        lines = [
            f"-- OSM-named streets for unnamed tot-lots in {state}.",
            "-- Only updates rows still titled Playground. No Google Places.",
            "begin;",
        ]
        for i in range(0, len(chunk), BATCH):
            batch = chunk[i : i + BATCH]
            values = ",\n  ".join(
                f"({q(r['id'])}, {q(r['name'])})" for r in batch
            )
            lines.append(
                "update public.venues v set name = n.name\n"
                "from (values\n  "
                + values
                + "\n) as n(public_id, name)\n"
                "where v.public_id = n.public_id\n"
                "  and v.venue_type = 'public_playground'\n"
                "  and v.name = 'Playground';"
            )
        lines.append("commit;")
        path.write_text("\n".join(lines) + "\n")
        paths.append(path)
        print("wrote", path.name, "rows", len(chunk), flush=True)
    return paths


def process_state(abbr: str, slug: str) -> int:
    dest = DL / f"{slug}.osm.pbf"
    download_pbf(slug, dest)
    plays = PlayHandler()
    plays.apply_file(str(dest), locations=True)
    print(abbr, "unnamed pads", len(plays.rows), flush=True)
    grid: dict[tuple[int, int], list[dict]] = defaultdict(list)
    for pad in plays.rows:
        grid[cell_key(pad["lat"], pad["lon"])].append(pad)
    roads = RoadHandler(dict(grid))
    roads.apply_file(str(dest), locations=True)
    updated = attach_streets(plays.rows)
    print(abbr, "with street", len(updated), flush=True)
    write_sql(abbr, updated)
    return len(updated)


def main() -> None:
    wanted = sys.argv[1:] or list(STATES)
    total = 0
    for abbr in wanted:
        key = abbr.upper()
        slug = STATES.get(key)
        if not slug:
            raise SystemExit(f"unknown state {abbr}; known: {', '.join(STATES)}")
        total += process_state(key, slug)
    print("updated", total)


if __name__ == "__main__":
    main()
