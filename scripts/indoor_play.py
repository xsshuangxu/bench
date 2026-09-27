"""Named indoor play / trampoline classifiers and Geofabrik extract."""

from __future__ import annotations

import hashlib
import re
from pathlib import Path

import osmium

ROOT = Path(__file__).resolve().parents[1]
DL = Path("/tmp/geofabrik-us")
SQL_DIR = ROOT / "supabase" / "seeds"
CHUNK = 80
NEAR_DEG = 0.002  # ~200 m — drop node+way duplicates of the same park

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

# Same type as Big Air / Sky Zone / Kids Empire / Get Air / iPlayology / LOL Kids.
CHAINS = (
    "sky zone",
    "urban air trampoline",
    "urban air adventure",
    "urban air",
    "get air",
    "big air trampoline",
    "big air adventure",
    "rockin jump",
    "rockin' jump",
    "altitude trampoline",
    "launch trampoline",
    "house of air",
    "defyr",
    "flight fit n fun",
    "flight trampoline",
    "planet bounce",
    "bounceu",
    "bounce u",
    "kids empire",
    "iplayology",
    "lol kids",
    "pump it up",
    "safari nation",
    "monkey joe's",
    "monkey joes",
    "we rock the spectrum",
    "rebounderz",
    "airtime trampoline",
    "high 5 trampoline",
    "high five trampoline",
    "superhero trampoline",
    "sky high trampoline",
    "skyhigh trampoline",
    "max air trampoline",
    "maxair trampoline",
    "airborne trampoline",
    "awesome jumps",
    "bounce mania",
    "airhop",
    "air hop",
    "circustrix",
)

LONG_BRANDS = (
    "urban air",
    "sky zone",
    "get air",
    "big air",
    "bounceu",
    "bounce u",
    "rockin' jump",
    "rockin jump",
)
SHORT_BRANDS = ("altitude", "launch", "defy")

INDOOR_PHRASES = (
    "indoor play center",
    "indoor playground",
    "indoor play place",
    "indoor playplace",
    "soft play",
    "kids indoor play",
)

def _phrase_re(token: str) -> re.Pattern[str]:
    return re.compile(rf"(?<!\w){re.escape(token)}(?!\w)")


CHAIN_RE = [_phrase_re(token) for token in CHAINS]
INDOOR_RE = [_phrase_re(token) for token in INDOOR_PHRASES]
BLOCK = (
    "smoke",
    "airship",
    "kids' spot",
    "kids spot",
    "airport",
    "school",
    "mcdonald",
    "camp ",
    "hospital",
    "church",
    "library",
    "burger king",
    "roasting",
    "corporate office",
    "parking lot",
    "inbound",
    "outbound",
    "soccer complex",
    "urban air field",
)


def public_id_for(osm_id: str) -> str:
    return "osm-" + hashlib.sha1(osm_id.encode()).hexdigest()[:12]


def tags_dict(tags: osmium.osm.TagList) -> dict[str, str]:
    return {t.k: t.v for t in tags}


def sql_quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


DEFY_BLOCK = ("pilates", "hair", "gravity", "lane", "taco", "tradition", "yoga")


def _is_defy_park(name: str) -> bool:
    lower = name.casefold()
    if any(bad in lower for bad in DEFY_BLOCK):
        return False
    if lower in {"defy", "defy trampoline park"} or lower.startswith("defy trampoline"):
        return True
    if "defy extreme" in lower:
        return True
    if lower.startswith("defy ") and len(lower.split()) <= 4:
        return True
    return False


def _is_brand_name(name: str, has_trampoline_tag: bool) -> bool:
    lower = name.casefold()
    for brand in LONG_BRANDS:
        if lower == brand or lower.startswith(f"{brand} "):
            return True
    for brand in SHORT_BRANDS:
        if lower == brand:
            return has_trampoline_tag
        if lower.startswith(f"{brand} trampoline") or lower.startswith(f"{brand} adventure"):
            return True
        if brand == "defy" and has_trampoline_tag and lower.startswith("defy "):
            return True
    return _is_defy_park(name)


def classify(tags: dict[str, str]) -> str | None:
    """Return venue_type or None. Named trampoline / known indoor-play chains only."""
    if tags.get("access") in ("private", "no"):
        return None
    name = (tags.get("name") or "").strip()
    brand = (tags.get("brand") or "").strip()
    if not name and not brand:
        return None
    sport = (tags.get("sport") or "").lower()
    leisure = (tags.get("leisure") or "").lower()
    text = f"{name} {brand} {sport} {leisure}".lower()
    if any(bad in text for bad in BLOCK):
        return None
    display = name or brand
    if display.casefold() in {"soft play area", "indoor playground", "indoor play", "playground"}:
        return None
    has_trampoline_tag = "trampoline" in sport or leisure == "trampoline"
    jump_street = display.casefold() == "jump street" or display.casefold().startswith("jump street ")
    chain = (
        any(rx.search(text) for rx in CHAIN_RE)
        or _is_brand_name(display, has_trampoline_tag)
        or jump_street
    )
    indoor_phrase = any(rx.search(text) for rx in INDOOR_RE)
    name_says_park = "trampoline" in name.lower() or "trampoline" in brand.lower()
    trampoline = (
        name_says_park
        or "trampoline park" in text
        or "trampoline and adventure" in text
        or (has_trampoline_tag and chain)
    )
    indoor_named = leisure == "playground" and tags.get("indoor") == "yes" and (chain or indoor_phrase)
    if trampoline:
        return "trampoline_park"
    if chain or indoor_named or indoor_phrase:
        return "indoor_play_center"
    return None


def area_label(tags: dict[str, str], state: str) -> str:
    city = (tags.get("addr:city") or "").strip()
    street = (tags.get("addr:street") or "").strip()
    if city and street:
        return f"{city} · {street}"
    if city:
        return f"{city}, {state}"
    return state


def row_from(osm_id: str, tags: dict[str, str], lat: float, lon: float, state: str) -> dict:
    kind = classify(tags)
    assert kind
    name = (tags.get("name") or tags.get("brand") or "Indoor play").strip()
    return {
        "id": public_id_for(osm_id),
        "osmId": osm_id,
        "name": name,
        "venueType": kind,
        "areaLabel": area_label(tags, state),
        "lat": round(lat, 6),
        "lon": round(lon, 6),
    }


def ways_to_rows(state: str, pending: dict[int, dict], coords: dict[int, tuple[float, float]]) -> list[dict]:
    rows: list[dict] = []
    for way_id, item in pending.items():
        pts = [coords[ref] for ref in item["refs"] if ref in coords]
        if len(pts) < 2:
            continue
        lat = sum(p[0] for p in pts) / len(pts)
        lon = sum(p[1] for p in pts) / len(pts)
        rows.append(row_from(f"way/{way_id}", item["tags"], lat, lon, state))
    return rows


def is_near_dup(a: dict, b: dict) -> bool:
    if a["name"].casefold() != b["name"].casefold():
        return False
    return abs(a["lat"] - b["lat"]) < NEAR_DEG and abs(a["lon"] - b["lon"]) < NEAR_DEG


def dedupe(venues: list[dict]) -> list[dict]:
    """Prefer nodes when a way outlines the same named park."""
    kept: list[dict] = []
    for row in sorted(venues, key=lambda v: (0 if v["osmId"].startswith("node/") else 1, v["osmId"])):
        if any(is_near_dup(row, prev) for prev in kept):
            continue
        kept.append(row)
    return kept


def write_sql_chunks(venues: list[dict], prefix: str) -> list[Path]:
    paths: list[Path] = []
    if not venues:
        return paths
    chunk: list[dict] = []
    part = 1

    def flush() -> None:
        nonlocal chunk, part
        if not chunk:
            return
        path = SQL_DIR / f"{prefix}_{part:02d}.sql"
        lines = [
            f"-- US OSM indoor play / trampoline part {part:02d}",
            "-- Insert-only. Operator chain-* rows keep their public_id.",
            "begin;",
        ]
        batch: list[str] = []
        for v in chunk:
            batch.append(
                f"({sql_quote(v['id'])}, {sql_quote(v['name'])}, {sql_quote(v['venueType'])}, "
                f"{sql_quote(v['areaLabel'])}, ST_SetSRID(ST_MakePoint({v['lon']}, {v['lat']}), 4326)::geography, 200)"
            )
            if len(batch) >= CHUNK:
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
        chunk = []
        part += 1

    for v in venues:
        chunk.append(v)
        if len(chunk) >= 400:
            flush()
    flush()
    return paths


def extract_state(abbr: str, slug: str) -> list[dict]:
    dest = DL / f"{slug}.osm.pbf"
    if not dest.exists() or dest.stat().st_size < 1000:
        return []
    rows: list[dict] = []
    pending: dict[int, dict] = {}
    needed: set[int] = set()
    tagged = osmium.FileProcessor(str(dest)).with_filter(
        osmium.filter.KeyFilter("name", "sport", "leisure", "brand")
    )
    for obj in tagged:
        tags = tags_dict(obj.tags)
        if not classify(tags):
            continue
        if obj.is_node():
            try:
                rows.append(row_from(f"node/{obj.id}", tags, obj.location.lat, obj.location.lon, abbr))
            except Exception:
                continue
        elif obj.is_way():
            refs = [n.ref for n in obj.nodes]
            if len(refs) < 2:
                continue
            pending[obj.id] = {"tags": tags, "refs": refs}
            needed.update(refs)
    if pending:
        coords: dict[int, tuple[float, float]] = {}
        wanted = osmium.FileProcessor(str(dest), osmium.osm.NODE).with_filter(osmium.filter.IdFilter(needed))
        for obj in wanted:
            try:
                coords[obj.id] = (obj.location.lat, obj.location.lon)
            except Exception:
                continue
        rows.extend(ways_to_rows(abbr, pending, coords))
    return dedupe(rows)


def main() -> None:
    seen: set[str] = set()
    venues: list[dict] = []
    missing: list[str] = []
    for abbr, slug in STATES:
        dest = DL / f"{slug}.osm.pbf"
        if not dest.exists():
            print("skip", abbr, "no pbf", flush=True)
            missing.append(abbr)
            continue
        print("state", abbr, flush=True)
        added = 0
        for row in extract_state(abbr, slug):
            if row["osmId"] in seen:
                continue
            seen.add(row["osmId"])
            venues.append(row)
            added += 1
        print("  +", added, "total", len(venues), flush=True)
    venues = dedupe(venues)
    venues.sort(key=lambda v: (v["areaLabel"], v["name"], v["lat"]))
    paths = write_sql_chunks(venues, "us_osm_indoor")
    print("venues", len(venues), "files", [p.name for p in paths], "missing", missing)


if __name__ == "__main__":
    main()
