#!/usr/bin/env python3
"""Extract indoor play / trampoline venues from a Geofabrik state PBF.

Ops only. Does not call Overpass from the app.
Commercial trampoline parks are often untagged — those still need operator SQL.
"""

from __future__ import annotations

import hashlib
import sys
from collections import Counter
from pathlib import Path

import osmium

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

NAME_HINTS = (
    "trampoline",
    "sky zone",
    "get air",
    "urban air",
    "altitude trampoline",
    "big air",
    "rockin jump",
    "rockin' jump",
    "defyr",
    "flight fit",
    "planet bounce",
    "bounce u",
    "kids empire",
    "iplayology",
    "lol kids",
)


def public_id_for(osm_id: str) -> str:
    return "osm-" + hashlib.sha1(osm_id.encode()).hexdigest()[:12]


def tags_dict(tags: osmium.osm.TagList) -> dict[str, str]:
    return {t.k: t.v for t in tags}


def blob(tags: dict[str, str]) -> str:
    return " ".join(
        [
            tags.get("name", ""),
            tags.get("brand", ""),
            tags.get("sport", ""),
            tags.get("leisure", ""),
            tags.get("amenity", ""),
        ]
    ).lower()


def classify(tags: dict[str, str]) -> str | None:
    if tags.get("access") in ("private", "no"):
        return None
    text = blob(tags)
    if "mcdonald" in text or "playplace" in text:
        return None
    sport = (tags.get("sport") or "").lower()
    leisure = (tags.get("leisure") or "").lower()
    named = bool((tags.get("name") or "").strip())
    trampoline = "trampoline" in sport or "trampoline" in text
    indoor_named_play = leisure == "playground" and tags.get("indoor") == "yes" and named
    chain = named and any(hint in text for hint in NAME_HINTS)
    if not (trampoline or indoor_named_play or chain):
        return None
    if trampoline:
        return "trampoline_park"
    return "indoor_play_center"


def sql_quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


class IndoorHandler(osmium.SimpleHandler):
    def __init__(self, state: str) -> None:
        super().__init__()
        self.state = state
        self.rows: list[dict] = []
        self.skipped = Counter()

    def _accept(self, osm_id: str, tags: dict[str, str], lat: float, lon: float) -> None:
        kind = classify(tags)
        if not kind:
            self.skipped["skip"] += 1
            return
        name = (tags.get("name") or tags.get("brand") or "Indoor play").strip()
        city = (tags.get("addr:city") or "").strip()
        street = (tags.get("addr:street") or "").strip()
        if city and street:
            area = f"{city} · {street}"
        elif city:
            area = f"{city}, {self.state}"
        else:
            area = self.state
        self.rows.append(
            {
                "id": public_id_for(osm_id),
                "name": name,
                "venueType": kind,
                "areaLabel": area,
                "lat": round(lat, 6),
                "lon": round(lon, 6),
            }
        )

    def node(self, n: osmium.osm.Node) -> None:
        tags = tags_dict(n.tags)
        if not tags:
            return
        try:
            self._accept(f"node/{n.id}", tags, n.location.lat, n.location.lon)
        except Exception:
            self.skipped["nocoords"] += 1

    def way(self, w: osmium.osm.Way) -> None:
        tags = tags_dict(w.tags)
        if not tags:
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


def write_sql(venues: list[dict], path: Path) -> None:
    lines = [
        "-- OSM indoor play / trampoline (named). Insert-only vs playground rows.",
        "-- Operator chain rows (ie_west_indoor / us_indoor_operator) keep their public_id.",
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
        batch.append(
            f"({sql_quote(v['id'])}, {sql_quote(v['name'])}, {sql_quote(v['venueType'])}, "
            f"{sql_quote(v['areaLabel'])}, ST_SetSRID(ST_MakePoint({v['lon']}, {v['lat']}), 4326)::geography, 200)"
        )
        if len(batch) >= 200:
            flush()
    flush()
    lines.append("commit;")
    path.write_text("\n".join(lines) + "\n")


def main() -> None:
    pbf = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/geofabrik-us/california.osm.pbf")
    state = sys.argv[2] if len(sys.argv) > 2 else "CA"
    if not pbf.exists():
        raise SystemExit(f"missing PBF: {pbf}")
    handler = IndoorHandler(state)
    handler.apply_file(str(pbf), locations=True)
    out = ROOT / "supabase" / "seeds" / f"us_osm_indoor_{state.lower()}.sql"
    write_sql(handler.rows, out)
    print(f"{state} indoor/trampoline {len(handler.rows)} → {out}")
    print(f"skipped {dict(handler.skipped)}")


if __name__ == "__main__":
    main()
