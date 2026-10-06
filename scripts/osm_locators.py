"""OSM-verified locators for unnamed tot-lots.

Only attach a feature that exists as an OSM way with tags + measured distance.
Never invent pool/court/cross-street copy.
"""

from __future__ import annotations

import math
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

CROSS_MAX_M = 100
PARK_MAX_M = 80
POOL_MAX_M = 70
PITCH_MAX_M = 50
POOL_MIN_AREA_M2 = 120
PRIVATE_ACCESS = {"private", "no"}

PREFERRED_HIGHWAY = {
    "residential",
    "living_street",
    "service",
    "pedestrian",
    "footway",
    "path",
    "cycleway",
    "unclassified",
    "tertiary",
    "tertiary_link",
}
FALLBACK_HIGHWAY = {"secondary", "secondary_link", "primary", "primary_link"}
SKIP_HIGHWAY = {
    "motorway",
    "motorway_link",
    "trunk",
    "trunk_link",
    "construction",
    "proposed",
}

SPORT_LABEL = {
    "basketball": "basketball court",
    "baseball": "baseball field",
    "soccer": "soccer field",
    "tennis": "tennis court",
    "badminton": "badminton court",
    "swimming": "pool",
}

TRAILING_NUM = re.compile(r"\s+\((\d+)\)$")
PLAY_PREFIX = "Playground · "


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def min_dist_to_polyline(lat: float, lon: float, pts: list[tuple[float, float]]) -> float | None:
    if not pts:
        return None
    best = haversine_m(lat, lon, pts[0][0], pts[0][1])
    for a, b in zip(pts, pts[1:]):
        seg = haversine_m(a[0], a[1], b[0], b[1])
        steps = max(1, int(seg / 8))
        for i in range(steps + 1):
            t = i / steps if steps else 0
            plat = a[0] + t * (b[0] - a[0])
            plon = a[1] + t * (b[1] - a[1])
            d = haversine_m(lat, lon, plat, plon)
            if d < best:
                best = d
    return best


def polygon_area_m2(pts: list[tuple[float, float]]) -> float:
    if len(pts) < 4:
        return 0.0
    lat0 = pts[0][0]
    m_lat = 111320.0
    m_lon = 111320.0 * math.cos(math.radians(lat0))
    xy = [((p[1] - pts[0][1]) * m_lon, (p[0] - pts[0][0]) * m_lat) for p in pts]
    area = 0.0
    for i in range(len(xy) - 1):
        area += xy[i][0] * xy[i + 1][1] - xy[i + 1][0] * xy[i][1]
    return abs(area) / 2.0


def parse_osm_xml(path: Path) -> list[dict[str, Any]]:
    tree = ET.parse(path)
    root = tree.getroot()
    nodes: dict[str, tuple[float, float]] = {}
    for n in root.findall("node"):
        nodes[n.attrib["id"]] = (float(n.attrib["lat"]), float(n.attrib["lon"]))
    ways: list[dict[str, Any]] = []
    for w in root.findall("way"):
        tags = {t.attrib["k"]: t.attrib["v"] for t in w.findall("tag")}
        pts = [nodes[r.attrib["ref"]] for r in w.findall("nd") if r.attrib["ref"] in nodes]
        if not pts:
            continue
        clat = sum(p[0] for p in pts) / len(pts)
        clon = sum(p[1] for p in pts) / len(pts)
        ways.append(
            {
                "id": w.attrib["id"],
                "osmId": f"way/{w.attrib['id']}",
                "tags": tags,
                "pts": pts,
                "clat": clat,
                "clon": clon,
            }
        )
    return ways


def primary_street(name: str) -> str | None:
    raw = name.strip()
    if not raw.startswith(PLAY_PREFIX):
        return None
    street = TRAILING_NUM.sub("", raw[len(PLAY_PREFIX) :]).strip()
    if " & " in street:
        street = street.split(" & ", 1)[0].strip()
    return street or None


def _access_blocked(tags: dict[str, str]) -> bool:
    return tags.get("access", "").lower() in PRIVATE_ACCESS


def _sport_tokens(tags: dict[str, str]) -> list[str]:
    raw = tags.get("sport") or ""
    return [p.strip().lower() for p in re.split(r"[;/]", raw) if p.strip()]


def _ref(way: dict[str, Any], distance_m: float, extra: dict[str, Any] | None = None) -> dict[str, Any]:
    row = {
        "name": (way["tags"].get("name") or "").strip() or None,
        "distanceM": int(round(distance_m)),
        "osmWay": way["osmId"],
        "tags": {
            k: way["tags"][k]
            for k in ("leisure", "amenity", "sport", "access", "highway", "name")
            if k in way["tags"]
        },
    }
    if extra:
        row.update(extra)
    return row


def pick_locator(
    lat: float,
    lon: float,
    street: str,
    ways: list[dict[str, Any]],
) -> dict[str, Any]:
    skipped: list[dict[str, Any]] = []
    street_l = street.lower()

    roads: list[tuple[float, str, dict[str, Any]]] = []
    for way in ways:
        tags = way["tags"]
        hw = tags.get("highway")
        name = (tags.get("name") or "").strip()
        if not hw or not name:
            continue
        if hw in SKIP_HIGHWAY:
            continue
        if hw not in PREFERRED_HIGHWAY and hw not in FALLBACK_HIGHWAY:
            continue
        d = min_dist_to_polyline(lat, lon, way["pts"])
        if d is None:
            continue
        roads.append((d, name, way))

    best_by_name: dict[str, tuple[float, dict[str, Any]]] = {}
    for d, name, way in roads:
        key = name.lower()
        if key not in best_by_name or d < best_by_name[key][0]:
            best_by_name[key] = (d, way)

    cross = None
    preferred = []
    fallback = []
    for name, (d, way) in best_by_name.items():
        if name == street_l:
            continue
        hw = way["tags"].get("highway", "")
        bucket = preferred if hw in PREFERRED_HIGHWAY else fallback
        bucket.append((d, name, way))
    preferred.sort()
    fallback.sort()
    for pool in (preferred, fallback):
        if not pool:
            continue
        d, name, way = pool[0]
        if d <= CROSS_MAX_M:
            title_name = way["tags"]["name"].strip()
            cross = _ref(way, d, {"name": title_name})
            break
        skipped.append(
            {
                "kind": "cross_street",
                "reason": f"nearest other road {d:.0f}m > {CROSS_MAX_M}m",
                **_ref(way, d, {"name": way["tags"]["name"].strip()}),
            }
        )
        break

    named_park = None
    for way in ways:
        tags = way["tags"]
        if tags.get("leisure") != "park":
            continue
        name = (tags.get("name") or "").strip()
        if not name:
            skipped.append({"kind": "park", "reason": "unnamed leisure=park", **_ref(way, haversine_m(lat, lon, way["clat"], way["clon"]))})
            continue
        d = min_dist_to_polyline(lat, lon, way["pts"]) or haversine_m(lat, lon, way["clat"], way["clon"])
        if d <= PARK_MAX_M:
            if named_park is None or d < named_park["distanceM"]:
                named_park = _ref(way, d, {"name": name})
        else:
            skipped.append({"kind": "park", "reason": f"{d:.0f}m > {PARK_MAX_M}m", **_ref(way, d, {"name": name})})

    amenities: list[dict[str, Any]] = []

    def consider_pool(way: dict[str, Any], label: str) -> None:
        tags = way["tags"]
        d = min_dist_to_polyline(lat, lon, way["pts"]) or haversine_m(lat, lon, way["clat"], way["clon"])
        if _access_blocked(tags):
            skipped.append({"kind": "pool", "reason": f"access={tags.get('access')}", "label": label, **_ref(way, d)})
            return
        if d > POOL_MAX_M:
            skipped.append({"kind": "pool", "reason": f"{d:.0f}m > {POOL_MAX_M}m", "label": label, **_ref(way, d)})
            return
        if tags.get("leisure") == "swimming_pool" and not tags.get("access"):
            area = polygon_area_m2(way["pts"])
            if area < POOL_MIN_AREA_M2:
                skipped.append(
                    {
                        "kind": "pool",
                        "reason": f"untagged access and area {area:.0f}m² < {POOL_MIN_AREA_M2}",
                        "label": label,
                        **_ref(way, d),
                    }
                )
                return
        amenities.append(_ref(way, d, {"label": label}))

    for way in ways:
        tags = way["tags"]
        if _access_blocked(tags) and tags.get("leisure") in {"pitch", "swimming_pool", "sports_centre"}:
            d = min_dist_to_polyline(lat, lon, way["pts"]) or 0
            skipped.append({"kind": tags.get("leisure"), "reason": f"access={tags.get('access')}", **_ref(way, d)})
            continue
        if tags.get("leisure") == "swimming_pool":
            consider_pool(way, "pool")
            continue
        if tags.get("leisure") == "sports_centre" and "swimming" in _sport_tokens(tags):
            consider_pool(way, "pool")
            continue
        if tags.get("leisure") == "pitch":
            d = min_dist_to_polyline(lat, lon, way["pts"]) or haversine_m(lat, lon, way["clat"], way["clon"])
            sports = _sport_tokens(tags)
            label = next((SPORT_LABEL[s] for s in sports if s in SPORT_LABEL), None)
            if not label:
                skipped.append({"kind": "pitch", "reason": f"sport={tags.get('sport')!r} unused", **_ref(way, d)})
                continue
            if d <= PITCH_MAX_M:
                amenities.append(_ref(way, d, {"label": label}))
            else:
                skipped.append({"kind": "pitch", "reason": f"{d:.0f}m > {PITCH_MAX_M}m", "label": label, **_ref(way, d)})

    amenities.sort(key=lambda a: a["distanceM"])
    # At most two, nearest first, unique labels
    uniq: list[dict[str, Any]] = []
    seen_labels: set[str] = set()
    for a in amenities:
        lab = a.get("label")
        if not lab or lab in seen_labels:
            continue
        seen_labels.add(lab)
        uniq.append(a)
        if len(uniq) == 2:
            break

    return {
        "crossStreet": cross,
        "namedPark": named_park,
        "amenities": uniq,
        "skipped": skipped[:12],
    }


def pick_nearest_named_road(
    roads: list[tuple[float, str, str]],
) -> dict[str, Any] | None:
    """Nearest OSM-named road within CROSS_MAX_M. Preferred highway types first.

    roads: (distance_m, name, highway). Does not invent a street.
    """
    best: dict[str, tuple[float, str, str]] = {}
    for dist, name, highway in roads:
        if dist > CROSS_MAX_M:
            continue
        label = name.strip()
        if not label:
            continue
        if highway in SKIP_HIGHWAY:
            continue
        if highway not in PREFERRED_HIGHWAY and highway not in FALLBACK_HIGHWAY:
            continue
        key = label.casefold()
        if key not in best or dist < best[key][0]:
            best[key] = (dist, label, highway)
    if not best:
        return None
    preferred = [row for row in best.values() if row[2] in PREFERRED_HIGHWAY]
    pool = preferred or list(best.values())
    pool.sort(key=lambda row: row[0])
    primary_dist, primary, _hw = pool[0]
    cross = None
    for dist, label, _hw in pool[1:]:
        if label.casefold() != primary.casefold():
            cross = {"name": label, "distanceM": int(round(dist))}
            break
    return {
        "name": primary,
        "distanceM": int(round(primary_dist)),
        "crossStreet": cross,
    }


def display_name(street: str, locator: dict[str, Any]) -> str:
    cross = (locator.get("crossStreet") or {}).get("name")
    if cross:
        return f"Playground · {street} & {cross}"
    return f"Playground · {street}"


def display_area(city: str, street: str, locator: dict[str, Any], previous_area: str) -> str:
    bits: list[str] = []
    if city:
        bits.append(city)
    # Keep a neighborhood token from the previous area (The Preserve, Eastside, …)
    # only when it is not a street name we already store.
    prev = [p.strip() for p in (previous_area or "").split("·") if p.strip()]
    skip = {city.lower(), street.lower()}
    if locator.get("crossStreet"):
        skip.add(locator["crossStreet"]["name"].lower())
    for part in prev[1:]:
        if part.lower() in skip:
            continue
        if part.lower().startswith("playground"):
            continue
        # Drop previous street-only tails; keep named places
        if part.lower() == street.lower():
            continue
        bits.append(part)
        break
    park = locator.get("namedPark") or {}
    if park.get("name") and park["name"] not in bits:
        bits.append(park["name"])
    loc = street
    if locator.get("crossStreet"):
        loc = f"{street} & {locator['crossStreet']['name']}"
    joined = " · ".join(bits).lower()
    if loc.lower() not in joined:
        bits.append(loc)
    for a in locator.get("amenities") or []:
        lab = a.get("label")
        if lab and lab not in bits:
            bits.append(lab)
    return " · ".join(bits)


def sql_quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def write_playground_sql(venues: list[dict[str, Any]], path: Path) -> None:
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
    path.write_text("\n".join(lines) + "\n")
