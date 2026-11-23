#!/usr/bin/env python3
"""NM / NC / OH outdoor playgrounds + indoor rows Geofabrik missed the first pass.

Writes insert-only SQL parts after us_osm_playgrounds_43.sql.
Does not rewrite existing indoor_01/02.
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import importlib.util

from indoor_play import extract_state, sql_quote as indoor_q  # noqa: E402

_spec = importlib.util.spec_from_file_location(
    "gfb", ROOT / "scripts" / "import-geofabrik-us.py"
)
gfb = importlib.util.module_from_spec(_spec)
assert _spec.loader
_spec.loader.exec_module(gfb)
DL = gfb.DL
PlayHandler = gfb.PlayHandler
download_pbf = gfb.download_pbf
sql_quote = gfb.sql_quote

SQL_DIR = ROOT / "supabase" / "seeds"
MISSING = [("NM", "new-mexico"), ("NC", "north-carolina"), ("OH", "ohio")]
ROWS_PER_PART = 3200
BATCH = 80


def write_playground_parts(venues: list[dict], start_part: int) -> list[Path]:
    paths: list[Path] = []
    part = start_part
    for i in range(0, len(venues), ROWS_PER_PART):
        chunk = venues[i : i + ROWS_PER_PART]
        path = SQL_DIR / f"us_osm_playgrounds_{part:02d}.sql"
        lines = [
            f"-- US OSM playgrounds part {part} (NM/NC/OH hole fill)",
            "-- Insert-only: IE-West names stay.",
            "begin;",
        ]
        batch: list[str] = []
        for v in chunk:
            loc = f"ST_SetSRID(ST_MakePoint({v['lon']}, {v['lat']}), 4326)::geography"
            batch.append(
                f"({sql_quote(v['id'])}, {sql_quote(v['name'])}, "
                f"{sql_quote(v.get('venueType', 'public_playground'))}, "
                f"{sql_quote(v['areaLabel'])}, {loc}, {int(v.get('checkinRadiusM') or 250)})"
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
        paths.append(path)
        print("wrote", path.name, "rows", len(chunk), flush=True)
        part += 1
    return paths


def write_indoor(venues: list[dict]) -> Path | None:
    if not venues:
        return None
    path = SQL_DIR / "us_osm_indoor_03.sql"
    lines = [
        "-- US OSM indoor play / trampoline part 03 (NM/NC/OH hole fill)",
        "-- Insert-only. Does not replace 01/02.",
        "begin;",
    ]
    batch: list[str] = []
    for v in venues:
        batch.append(
            f"({indoor_q(v['id'])}, {indoor_q(v['name'])}, {indoor_q(v['venueType'])}, "
            f"{indoor_q(v['areaLabel'])}, ST_SetSRID(ST_MakePoint({v['lon']}, {v['lat']}), 4326)::geography, 200)"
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
    return path


def main() -> None:
    DL.mkdir(parents=True, exist_ok=True)
    plays: list[dict] = []
    indoor: list[dict] = []
    seen_osm: set[str] = set()
    for abbr, slug in MISSING:
        dest = DL / f"{slug}.osm.pbf"
        print("state", abbr, flush=True)
        download_pbf(slug, dest)
        handler = PlayHandler(abbr)
        handler.apply_file(str(dest), locations=True)
        for row in handler.rows:
            if row["osmId"] in seen_osm:
                continue
            seen_osm.add(row["osmId"])
            plays.append(row)
        print("  playgrounds", len(handler.rows), flush=True)
        for row in extract_state(abbr, slug):
            indoor.append(row)
        print("  indoor", len(indoor), flush=True)
    plays.sort(key=lambda v: (v["areaLabel"], v["name"], v["lat"]))
    write_playground_parts(plays, 44)
    write_indoor(indoor)
    print("playgrounds", len(plays), "indoor", len(indoor))


if __name__ == "__main__":
    main()
