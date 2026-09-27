#!/usr/bin/env python3
"""Greater LA indoor play operator fill. Official brand pages + OSM Nominatim.

Not Google Places. Not user GPS. Safe to re-run.
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from indoor_play import (  # noqa: E402
    BLOCK,
    INDOOR_RE,
    classify,
    sql_quote,
    tags_dict,
)

ROOT = Path(__file__).resolve().parents[1]
SQL = ROOT / "supabase" / "seeds" / "la_indoor_operator.sql"
UA = "GoodTen/1.0 (la indoor seed; osm-nominatim)"

# Ventura – Antelope Valley – OC – IE basin (not Palm Springs).
LAT_MIN, LAT_MAX = 33.40, 34.82
LON_MIN, LON_MAX = -119.30, -117.15

SKYZONE_SLUGS = [
    "alhambra",
    "cerritos",
    "covina",
    "huntington-beach-ca",
    "huntington-beach",
    "los-angeles-culver-city",
    "culver-city",
    "mission-viejo",
    "moreno-valley",
    "palmdale",
    "pico-rivera",
    "rancho-cucamonga",
    "riverside",
    "santa-ana",
    "santa-clarita-ca",
    "santa-clarita",
    "temecula",
    "thousand-oaks",
    "torrance",
    "van-nuys",
    "ventura",
]

URBANAIR_SLUGS = [
    "california-fullerton",
    "california-huntington-beach",
    "california-rowland-heights",
    "california-murrieta",
    "california-lancaster",
    "california-apple-valley",
    "california-corona",
    "california-riverside",
    "california-ontario",
    "california-anaheim",
    "california-irvine",
    "california-long-beach",
    "california-torrance",
    "california-van-nuys",
    "california-thousand-oaks",
    "california-ventura",
    "california-santa-clarita",
    "california-pasadena",
    "california-glendale",
    "california-burbank",
]

# Editorial / official addresses. Geocode with Nominatim when lat/lon missing.
# Museums and coming-soon parks are omitted.
INDEPENDENTS: list[dict] = [
    {"name": "Under the Sea", "address": "4147 Sepulveda Blvd, Culver City, CA 90230", "type": "indoor_play_center"},
    {"name": "Peekaboo Playland", "address": "2030 Colorado Boulevard, Los Angeles, CA 90041", "type": "indoor_play_center"},
    {"name": "AdventurePlex", "address": "1701 Marine Avenue, Manhattan Beach, CA 90266", "type": "indoor_play_center"},
    {"name": "Jump 'n Jammin Arcadia", "address": "400 South Baldwin Avenue, Arcadia, CA 91007", "type": "indoor_play_center"},
    {"name": "Jump 'n Jammin West Covina", "address": "112 Plaza Drive, West Covina, CA 91790", "type": "indoor_play_center"},
    {"name": "Jump 'n Jammin Moreno Valley", "address": "22500 Town Circle, Moreno Valley, CA 92553", "type": "indoor_play_center"},
    {"name": "Jump 'n Jammin Oxnard", "address": "670 Collection Blvd, Oxnard, CA 93036", "type": "indoor_play_center"},
    {"name": "Pretend City", "address": "29 Hubble, Irvine, CA 92618", "type": "indoor_play_center"},
    {"name": "Billy Beez Anaheim", "address": "400 West Disney Way Suite 189, Anaheim, CA 92802", "type": "indoor_play_center"},
    {"name": "Billy Beez Valencia", "address": "24201 Valencia Blvd Unit 2380, Valencia, CA 91355", "type": "indoor_play_center"},
    {"name": "Scooter's Jungle El Segundo", "address": "606 Hawaii Street, El Segundo, CA 90245", "type": "indoor_play_center"},
    {"name": "Scooter's Jungle Placentia", "address": "921 S Via Rodeo, Placentia, CA 92870", "type": "indoor_play_center"},
    {"name": "Scooter's Jungle Valencia", "address": "28230 Constellation Rd, Valencia, CA 91355", "type": "indoor_play_center"},
    {"name": "Wild Child Gym Culver City", "address": "9715 Washington Blvd, Culver City, CA 90232", "type": "indoor_play_center"},
    {"name": "Kids World Oak Park", "address": "618 Lindero Canyon Road, Oak Park, CA 91377", "type": "indoor_play_center"},
    {"name": "My Lil' Town Granada Hills", "address": "16909 Devonshire Blvd, Granada Hills, CA 91344", "type": "indoor_play_center"},
    {"name": "Dream Big Children's Center Monrovia", "address": "612 S Myrtle Ave Suite 100, Monrovia, CA 91016", "type": "indoor_play_center"},
    {"name": "Dream Big Children's Center Ontario", "address": "1520 N Mountain Ave #206, Ontario, CA 91762", "type": "indoor_play_center"},
    {"name": "Dream Big Children's Center Riverside", "address": "6876 Magnolia Ave, Riverside, CA 92506", "type": "indoor_play_center"},
    {"name": "Seascape Kids Fun", "address": "4771 E Hunter Ave, Anaheim, CA 92807", "type": "indoor_play_center"},
    {"name": "Posh & Petite Playhouse", "address": "21921 Ventura Boulevard, Woodland Hills, CA 91364", "type": "indoor_play_center"},
    {"name": "Munchkins Indoor Playplace", "address": "10923 Magnolia Blvd, North Hollywood, CA 91601", "type": "indoor_play_center"},
    {"name": "Candy Land Indoor Playground", "address": "14564 Ventura Blvd, Sherman Oaks, CA 91403", "type": "indoor_play_center"},
    {"name": "Funland on Sunland", "address": "8701 Sunland Blvd, Sun Valley, CA 91352", "type": "indoor_play_center"},
    {"name": "PlayLab Eagle Rock", "address": "1431 Colorado Blvd, Los Angeles, CA 90041", "type": "indoor_play_center"},
    {"name": "We Rock the Spectrum Northridge", "address": "19520 Nordhoff St, Northridge, CA 91324", "type": "indoor_play_center"},
    {"name": "We Rock the Spectrum Tarzana", "address": "5520 Crebs Ave, Tarzana, CA 91356", "type": "indoor_play_center"},
    {"name": "We Rock the Spectrum Studio City", "address": "4397 Tujunga Ave, Studio City, CA 91604", "type": "indoor_play_center"},
    {"name": "We Rock the Spectrum Santa Monica", "address": "1909 Santa Monica Blvd, Santa Monica, CA 90404", "type": "indoor_play_center"},
    {"name": "We Rock the Spectrum Agoura Hills", "address": "30315 Canwood St, Agoura Hills, CA 91301", "type": "indoor_play_center"},
    {"name": "Kids Empire Anaheim", "address": "1440 N State College Blvd, Anaheim, CA 92806", "type": "indoor_play_center"},
    {"name": "Kids Empire Woodland Hills", "address": "6400 Owensmouth Ave, Woodland Hills, CA 91367", "type": "indoor_play_center"},
    {"name": "Kids Empire South Gate", "address": "8500 Long Beach Blvd, South Gate, CA 90280", "type": "indoor_play_center"},
    {"name": "Kids Empire Monrovia", "address": "721 E Huntington Dr, Monrovia, CA 91016", "type": "indoor_play_center"},
    {"name": "Kids Empire Northridge", "address": "19500 Plummer St, Northridge, CA 91324", "type": "indoor_play_center"},
    {"name": "Kids Empire Fullerton", "address": "1979 W Malvern Ave, Fullerton, CA 92833", "type": "indoor_play_center"},
    {"name": "Kids Empire Pomona", "address": "Garey Ave and Foothill Blvd, Pomona, CA 91767", "type": "indoor_play_center"},
    {"name": "Adam's Garden", "address": "15301 Ventura Blvd Ste P37, Sherman Oaks, CA 91403", "type": "indoor_play_center"},
    {"name": "BallnBounce Los Angeles", "address": "8471 Beverly Blvd #203, Los Angeles, CA 90048", "type": "indoor_play_center"},
    {"name": "BallnBounce Encino", "address": "17200 Ventura Blvd #120, Encino, CA 91316", "type": "indoor_play_center"},
    {"name": "Funzy Indoor Playground", "address": "20655 Soledad Canyon Rd #24, Santa Clarita, CA 91351", "type": "indoor_play_center"},
    {"name": "La La Land Indoor Play Space", "address": "443 Irving Dr Ste F, Burbank, CA 91504", "type": "indoor_play_center"},
    {"name": "Kids Planet Canoga Park", "address": "6600 Topanga Canyon Boulevard Space 125, Canoga Park, CA 91303", "type": "indoor_play_center"},
    {"name": "Castle & Crown", "address": "2012 W Burbank Blvd, Burbank, CA 91506", "type": "indoor_play_center"},
    {"name": "Enchanted Wonderland", "address": "24510 Town Center Drive #150, Santa Clarita, CA 91355", "type": "indoor_play_center"},
    {"name": "Imaginology Kids", "address": "2501 West Sunset Boulevard, Los Angeles, CA 90026", "type": "indoor_play_center"},
    {"name": "Funbox Arcadia", "address": "400 S Baldwin Ave, Arcadia, CA 91007", "type": "indoor_play_center"},
    {"name": "Looma Space", "address": "2065 Palos Verdes Drive North, Lomita, CA 90717", "type": "indoor_play_center"},
    {"name": "Pamper & Play", "address": "2279 Westwood Blvd, Los Angeles, CA 90064", "type": "indoor_play_center"},
    {"name": "My Little Paris Cafe and Play", "address": "416 E Las Tunas Dr, San Gabriel, CA 91776", "type": "indoor_play_center"},
    {"name": "Altitude Trampoline Park San Dimas", "address": "533 W Arrow Hwy, San Dimas, CA 91773", "type": "trampoline_park"},
    {"name": "Altitude Trampoline Park Eastvale", "address": "5270 Hamner Avenue, Eastvale, CA 92880", "type": "trampoline_park"},
    {"name": "Pump It Up Van Nuys", "address": "6862 Hayvenhurst Ave Unit B, Van Nuys, CA 91406", "type": "indoor_play_center"},
    {"name": "Big Air Trampoline Park Corona", "address": "705 N Main St, Corona, CA 92880", "type": "trampoline_park", "lat": 33.89029, "lon": -117.56262},
    {"name": "Get Air Corona", "address": "2780 Cabot Drive, Corona, CA 92883", "type": "trampoline_park", "lat": 33.8143371, "lon": -117.5042311},
    {"name": "iPlayology Corona", "address": "2780 Cabot Drive, Corona, CA 92883", "type": "indoor_play_center", "lat": 33.8140648, "lon": -117.5043639},
    {"name": "LOL Kids Club Ontario", "address": "3770 Milliken Ave, Ontario, CA 91761", "type": "indoor_play_center", "lat": 34.0570104, "lon": -117.5580818},
    {"name": "Sky Zone Rancho Cucamonga", "address": "8870 Foothill Blvd, Rancho Cucamonga, CA 91730", "type": "trampoline_park", "lat": 34.1063989, "lon": -117.5931084},
    {"name": "Kids Empire Ontario", "address": "4190 W G St, Ontario, CA 91762", "type": "indoor_play_center", "lat": 34.0711709, "lon": -117.6525468},
]


def in_bbox(lat: float, lon: float) -> bool:
    return LAT_MIN <= lat <= LAT_MAX and LON_MIN <= lon <= LON_MAX


def slug_id(prefix: str, name: str, city: str) -> str:
    raw = f"{prefix}:{name.casefold()}:{city.casefold()}"
    return prefix + "-" + hashlib.sha1(raw.encode()).hexdigest()[:10]


def http_get(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,application/json"})
    with urllib.request.urlopen(req, timeout=40) as resp:
        return resp.read().decode("utf-8", "replace")


def parse_jsonld_places(html: str) -> list[dict]:
    out: list[dict] = []
    for raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S | re.I):
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            continue
        nodes = data if isinstance(data, list) else data.get("@graph", [data])
        for node in nodes:
            if not isinstance(node, dict):
                continue
            geo = node.get("geo") or {}
            addr = node.get("address") or {}
            try:
                lat = float(geo.get("latitude"))
                lon = float(geo.get("longitude"))
            except (TypeError, ValueError):
                continue
            street = addr.get("streetAddress") or ""
            city = addr.get("addressLocality") or ""
            name = node.get("name") or city
            if "coming soon" in (node.get("description") or "").lower():
                continue
            out.append({"name": name, "lat": lat, "lon": lon, "street": street, "city": city})
    return out


def fetch_skyzone() -> list[dict]:
    rows: list[dict] = []
    seen: set[tuple[float, float]] = set()
    for slug in SKYZONE_SLUGS:
        url = f"https://www.skyzone.com/{slug}/"
        try:
            html = http_get(url)
        except Exception as exc:
            print("skyzone miss", slug, exc, flush=True)
            continue
        if "coming soon" in html.lower() and "latitude" not in html.lower():
            continue
        for place in parse_jsonld_places(html):
            key = (round(place["lat"], 4), round(place["lon"], 4))
            if key in seen or not in_bbox(place["lat"], place["lon"]):
                continue
            seen.add(key)
            city = place["city"] or slug.replace("-", " ").title()
            rows.append(
                {
                    "id": slug_id("chain", "Sky Zone", city),
                    "name": f"Sky Zone {city}" if "sky zone" not in place["name"].lower() else place["name"],
                    "venueType": "trampoline_park",
                    "areaLabel": f"{city} · {place['street']}".strip(" ·") if place["street"] else city,
                    "lat": round(place["lat"], 6),
                    "lon": round(place["lon"], 6),
                }
            )
            print("skyzone", city, place["lat"], place["lon"], flush=True)
        time.sleep(0.4)
    return rows


def fetch_urbanair() -> list[dict]:
    rows: list[dict] = []
    seen: set[tuple[float, float]] = set()
    for slug in URBANAIR_SLUGS:
        url = f"https://www.urbanair.com/{slug}/"
        try:
            html = http_get(url)
        except Exception as exc:
            print("urbanair miss", slug, exc, flush=True)
            continue
        if "coming soon" in html.lower():
            print("urbanair soon", slug, flush=True)
            continue
        places = parse_jsonld_places(html)
        if not places:
            m = re.search(r"(\d{3,5}[\w .#-]+),\s*([A-Za-z .]+),\s*California\s+(\d{5})", html)
            if m:
                places = [{"name": "Urban Air", "lat": None, "lon": None, "street": m.group(1), "city": m.group(2).strip()}]
        for place in places:
            lat, lon = place.get("lat"), place.get("lon")
            if lat is None:
                geo = nominatim(f"{place.get('street','')}, {place.get('city','')}, CA")
                if not geo:
                    continue
                lat, lon = geo
            if not in_bbox(lat, lon):
                continue
            key = (round(lat, 4), round(lon, 4))
            if key in seen:
                continue
            seen.add(key)
            city = place.get("city") or slug.replace("california-", "").replace("-", " ").title()
            rows.append(
                {
                    "id": slug_id("chain", "Urban Air", city),
                    "name": f"Urban Air {city}",
                    "venueType": "trampoline_park",
                    "areaLabel": f"{city} · {place.get('street','')}".strip(" ·"),
                    "lat": round(lat, 6),
                    "lon": round(lon, 6),
                }
            )
            print("urbanair", city, lat, lon, flush=True)
        time.sleep(0.4)
    return rows


def nominatim(query: str) -> tuple[float, float] | None:
    q = urllib.parse.urlencode({"q": query, "format": "json", "limit": 1, "countrycodes": "us"})
    url = f"https://nominatim.openstreetmap.org/search?{q}"
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode())
    except Exception as exc:
        print("nominatim err", query, exc, flush=True)
        return None
    time.sleep(1.05)
    if not data:
        return None
    return float(data[0]["lat"]), float(data[0]["lon"])


def city_from_address(address: str) -> str:
    m = re.search(r",\s*([^,]+),\s*CA", address)
    return m.group(1).strip() if m else "CA"


def street_from_address(address: str) -> str:
    return address.split(",")[0].strip()


def geocode_independents() -> list[dict]:
    rows: list[dict] = []
    for item in INDEPENDENTS:
        lat, lon = item.get("lat"), item.get("lon")
        if lat is None or lon is None:
            geo = nominatim(item["address"])
            if not geo:
                print("skip no geo", item["name"], flush=True)
                continue
            lat, lon = geo
        if not in_bbox(lat, lon):
            print("skip bbox", item["name"], lat, lon, flush=True)
            continue
        city = city_from_address(item["address"])
        street = street_from_address(item["address"])
        rows.append(
            {
                "id": slug_id("la", item["name"], city),
                "name": item["name"],
                "venueType": item["type"],
                "areaLabel": f"{city} · {street}",
                "lat": round(lat, 6),
                "lon": round(lon, 6),
            }
        )
        print("indie", item["name"], lat, lon, flush=True)
    return rows


def classify_la_osm(tags: dict[str, str]) -> str | None:
    """Broader than nationwide: named indoor playgrounds in the metro."""
    tight = classify(tags)
    if tight:
        return tight
    if tags.get("access") in ("private", "no"):
        return None
    name = (tags.get("name") or "").strip()
    if not name:
        return None
    text = f"{name} {tags.get('brand') or ''} {tags.get('leisure') or ''}".lower()
    if any(bad in text for bad in BLOCK):
        return None
    if tags.get("leisure") == "playground" and tags.get("indoor") == "yes":
        if name.casefold() in {"playground", "indoor playground", "soft play area"}:
            return None
        return "indoor_play_center"
    if any(rx.search(text) for rx in INDOOR_RE):
        return "indoor_play_center"
    return None


def osm_california_bbox() -> list[dict]:
    """Reuse nationwide extractor, then keep bbox + a looser indoor named pass is too heavy.

    The nationwide CA extract already ran; filter those SQL rows plus a second
    FileProcessor pass only if the PBF is present.
    """
    import osmium

    dest = Path("/tmp/geofabrik-us/california.osm.pbf")
    if not dest.exists():
        print("no CA pbf", flush=True)
        return []
    rows: list[dict] = []
    tagged = osmium.FileProcessor(str(dest)).with_filter(
        osmium.filter.KeyFilter("name", "sport", "leisure", "brand")
    )
    for obj in tagged:
        if not (obj.is_node() or obj.is_way()):
            continue
        tags = tags_dict(obj.tags)
        kind = classify_la_osm(tags)
        if not kind:
            continue
        try:
            if obj.is_node():
                lat, lon = obj.location.lat, obj.location.lon
            else:
                continue
        except Exception:
            continue
        if not in_bbox(lat, lon):
            continue
        name = (tags.get("name") or tags.get("brand") or "Indoor play").strip()
        city = (tags.get("addr:city") or "").strip()
        street = (tags.get("addr:street") or "").strip()
        area = f"{city} · {street}" if city and street else (city or "CA")
        rows.append(
            {
                "id": "osm-" + hashlib.sha1(f"{'node' if obj.is_node() else 'way'}/{obj.id}".encode()).hexdigest()[:12],
                "name": name,
                "venueType": kind,
                "areaLabel": area,
                "lat": round(lat, 6),
                "lon": round(lon, 6),
            }
        )
    print("osm bbox", len(rows), flush=True)
    return rows


def dedupe(rows: list[dict]) -> list[dict]:
    kept: list[dict] = []
    for row in rows:
        if any(
            abs(row["lat"] - prev["lat"]) < 0.002
            and abs(row["lon"] - prev["lon"]) < 0.002
            and row["name"].casefold().split()[0] == prev["name"].casefold().split()[0]
            for prev in kept
        ):
            continue
        kept.append(row)
    return kept


def write_sql(rows: list[dict]) -> None:
    rows = sorted(rows, key=lambda r: (r["areaLabel"], r["name"]))
    lines = [
        "-- Greater LA indoor play / trampoline. Operator + official brand geo + Nominatim.",
        "-- Bbox: Ventura–AV–OC–IE basin. Insert/upsert by public_id. No cafés. No Google Places.",
        "begin;",
        "insert into public.venues (public_id, name, venue_type, area_label, location, checkin_radius_m) values",
    ]
    values = []
    for v in rows:
        values.append(
            f"  ({sql_quote(v['id'])}, {sql_quote(v['name'])}, {sql_quote(v['venueType'])}, "
            f"{sql_quote(v['areaLabel'])}, ST_SetSRID(ST_MakePoint({v['lon']}, {v['lat']}), 4326)::geography, 200)"
        )
    lines.append(",\n".join(values))
    lines.append(
        "on conflict (public_id) do update set\n"
        "  name = excluded.name,\n"
        "  venue_type = excluded.venue_type,\n"
        "  area_label = excluded.area_label,\n"
        "  location = excluded.location,\n"
        "  checkin_radius_m = excluded.checkin_radius_m,\n"
        "  is_active = true;"
    )
    lines.append("commit;")
    SQL.write_text("\n".join(lines) + "\n")
    print("wrote", SQL.name, "rows", len(rows), flush=True)


def main() -> None:
    rows: list[dict] = []
    rows.extend(fetch_skyzone())
    rows.extend(fetch_urbanair())
    rows.extend(geocode_independents())
    rows.extend(osm_california_bbox())
    rows = [r for r in rows if in_bbox(r["lat"], r["lon"])]
    rows = dedupe(rows)
    write_sql(rows)


if __name__ == "__main__":
    main()
