#!/usr/bin/env python3
"""Turn street-inferred titles into honest locators.

Edison Avenue Playground  →  Playground · Edison Avenue
Harada Heritage Park Playground stays (official / park name).
"""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "data" / "venues"
SQL_PATH = ROOT / "supabase" / "seeds" / "ie_west_venues.sql"

OFFICIAL = re.compile(
    r"\b(park|recreation|heritage|garden|memorial|regional|plaza|center|centre|commons)\b",
    re.I,
)
STREET_TAIL = re.compile(
    r"\b(avenue|ave|drive|dr|street|st|road|rd|circle|court|ct|lane|ln|paseo|"
    r"way|place|pl|boulevard|blvd|trail|highway|hwy)\b",
    re.I,
)
TRAILING_NUM = re.compile(r"\s+\((\d+)\)$")


def sql_quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def rewrite_name(name: str) -> str | None:
    raw = name.strip()
    if raw.startswith("Playground · "):
        return None
    num_m = TRAILING_NUM.search(raw)
    suffix = f" ({num_m.group(1)})" if num_m else ""
    base = TRAILING_NUM.sub("", raw)
    base = re.sub(r"\s+Playground$", "", base, flags=re.I).strip()
    if OFFICIAL.search(base) or not STREET_TAIL.search(base):
        return None
    return f"Playground · {base}{suffix}"


def write_sql(venues: list[dict]) -> None:
    lines = [
        "-- IE-West playgrounds. Upsert display names (park official; street as locator).",
        "begin;",
    ]
    for v in venues:
        lat, lon = v["lat"], v["lon"]
        radius = int(v.get("checkinRadiusM") or 250)
        loc = f"ST_SetSRID(ST_MakePoint({lon}, {lat}), 4326)::geography"
        lines.append(
            "insert into public.venues (public_id, name, venue_type, area_label, location, checkin_radius_m) values ("
            f"{sql_quote(v['id'])}, {sql_quote(v['name'])}, {sql_quote(v.get('venueType', 'public_playground'))}, "
            f"{sql_quote(v['areaLabel'])}, {loc}, {radius}"
            ") on conflict (public_id) do update set name=excluded.name, area_label=excluded.area_label, "
            "location=excluded.location, checkin_radius_m=excluded.checkin_radius_m, is_active=true;"
        )
    lines.append("commit;")
    SQL_PATH.write_text("\n".join(lines) + "\n")


def main() -> None:
    src = Path("/tmp/ie-west.server.streets.json")
    if not src.exists():
        src = OUT_DIR / "ie-west.server.json"
    payload = json.loads(src.read_text())
    venues = payload["venues"]
    changed = 0
    for v in venues:
        nxt = rewrite_name(v["name"])
        if not nxt:
            continue
        street = nxt.split(" · ", 1)[1]
        street = TRAILING_NUM.sub("", street).strip()
        area = v.get("areaLabel") or v.get("city") or ""
        if street.lower() not in area.lower():
            area = f"{area} · {street}" if area else street
        v["name"] = nxt
        v["areaLabel"] = area
        changed += 1

    notes = [
        "Official / park OSM names kept as the card title.",
        "Street-only tot-lots use 'Playground · {street}' so Maps search uses the street, not a fake POI.",
        "Coordinates stay server-only.",
    ]
    payload["notes"] = notes
    payload["venues"] = venues
    client = []
    for v in venues:
        client.append(
            {k: v[k] for k in ("id", "name", "areaLabel", "venueType", "openUntil", "adultsPresent", "city") if k in v}
        )
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "ie-west.server.json").write_text(json.dumps(payload, indent=2) + "\n")
    (OUT_DIR / "ie-west.client.json").write_text(
        json.dumps({**payload, "venues": client}, indent=2) + "\n"
    )
    write_sql(venues)
    print("rewrote", changed, "street titles; official kept", len(venues) - changed)
    print("cities", dict(Counter(v.get("city") for v in venues)))


if __name__ == "__main__":
    main()
