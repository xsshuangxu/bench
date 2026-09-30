#!/usr/bin/env python3
"""Second Greater LA indoor pass.

Official Sky Zone JSON-LD for parks the first pass missed, plus independents
that already had addresses but Nominatim failed until the suite was stripped.
No Google Places. No guessed coordinates. Safe to re-run.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from la_indoor import SQL, dedupe, in_bbox, slug_id, write_sql  # noqa: E402

# Official skyzone.com JSON-LD (2026-09-30). Culver City / Moreno Valley pages 404.
SKYZONE_PASS2 = [
    {
        "name": "Sky Zone Alhambra",
        "street": "1021 S Meridian Avenue",
        "city": "Alhambra",
        "lat": 34.095287,
        "lon": -118.127015,
    },
    {
        "name": "Sky Zone Pico Rivera",
        "street": "6101 Rosemead Blvd",
        "city": "Pico Rivera",
        "lat": 33.983069,
        "lon": -118.096735,
    },
    {
        "name": "Sky Zone Mission Viejo",
        "street": "25222 El Paseo Road",
        "city": "Mission Viejo",
        "lat": 33.582844,
        "lon": -117.673512,
    },
    {
        "name": "Sky Zone Thousand Oaks",
        "street": "193 N Moorpark Road",
        "city": "Thousand Oaks",
        "lat": 34.182396,
        "lon": -118.875986,
    },
    {
        "name": "Sky Zone Ventura",
        "street": "2825 Johnson Dr",
        "city": "Ventura",
        "lat": 34.2491,
        "lon": -119.196,
    },
]

# Same plaza as existing osm Rockin' Jump Palmdale — update that row, do not insert.
PALMDALE = {
    "id": "osm-16e3f00243d3",
    "name": "Sky Zone Palmdale",
    "venueType": "trampoline_park",
    "areaLabel": "Palmdale · 1301 W Rancho Vista Blvd",
    "lat": 34.603822,
    "lon": -118.153411,
}

# Addresses already in la_indoor.INDEPENDENTS; coords from Nominatim on the street
# (suite stripped). Castle & Crown / Pump It Up Van Nuys still have no geo — omitted.
INDIES_PASS2 = [
    {
        "name": "Dream Big Children's Center Monrovia",
        "city": "Monrovia",
        "street": "612 S Myrtle Ave",
        "lat": 34.145454,
        "lon": -118.00076,
    },
    {
        "name": "Dream Big Children's Center Ontario",
        "city": "Ontario",
        "street": "1520 N Mountain Ave",
        "lat": 34.086648,
        "lon": -117.669032,
    },
    {
        "name": "Adam's Garden",
        "city": "Sherman Oaks",
        "street": "15301 Ventura Blvd",
        "lat": 34.154279,
        "lon": -118.467062,
    },
    {
        "name": "BallnBounce Los Angeles",
        "city": "Los Angeles",
        "street": "8471 Beverly Blvd",
        "lat": 34.076125,
        "lon": -118.375479,
    },
    {
        "name": "BallnBounce Encino",
        "city": "Encino",
        "street": "17200 Ventura Blvd",
        "lat": 34.159905,
        "lon": -118.507536,
    },
    {
        "name": "Funzy Indoor Playground",
        "city": "Santa Clarita",
        "street": "20655 Soledad Canyon Rd",
        "lat": 34.420885,
        "lon": -118.497381,
    },
    {
        "name": "La La Land Indoor Play Space",
        "city": "Burbank",
        "street": "443 Irving Dr",
        "lat": 34.200158,
        "lon": -118.327674,
    },
    {
        "name": "Kids Planet Canoga Park",
        "city": "Canoga Park",
        "street": "6600 Topanga Canyon Blvd",
        "lat": 34.191094,
        "lon": -118.603792,
    },
    {
        "name": "Enchanted Wonderland",
        "city": "Santa Clarita",
        "street": "24510 Town Center Drive",
        "lat": 34.417979,
        "lon": -118.563008,
    },
    {
        "name": "Scooter's Jungle Valencia",
        "city": "Valencia",
        "street": "28230 Constellation Rd",
        "lat": 34.449941,
        "lon": -118.576546,
    },
    {
        "name": "My Lil' Town Granada Hills",
        "city": "Granada Hills",
        "street": "16909 Devonshire St",
        "lat": 34.257589,
        "lon": -118.500332,
    },
]


def parse_sql() -> list[dict]:
    text = SQL.read_text()
    rows = []
    for m in re.finditer(
        r"\('([^']+)', '((?:[^']|'')*)', '([^']+)', '((?:[^']|'')*)', ST_SetSRID\(ST_MakePoint\(([^,]+), ([^)]+)\)",
        text,
    ):
        rows.append(
            {
                "id": m.group(1),
                "name": m.group(2).replace("''", "'"),
                "venueType": m.group(3),
                "areaLabel": m.group(4).replace("''", "'"),
                "lon": float(m.group(5)),
                "lat": float(m.group(6)),
            }
        )
    return rows


def main() -> None:
    rows = parse_sql()
    before = {r["id"] for r in rows}
    for r in rows:
        if r["id"] == PALMDALE["id"]:
            r.update(PALMDALE)
            print("rename", PALMDALE["id"], PALMDALE["name"])
    for z in SKYZONE_PASS2:
        if not in_bbox(z["lat"], z["lon"]):
            print("skip bbox", z["name"])
            continue
        rows.append(
            {
                "id": slug_id("chain", "Sky Zone", z["city"]),
                "name": z["name"],
                "venueType": "trampoline_park",
                "areaLabel": f"{z['city']} · {z['street']}",
                "lat": round(z["lat"], 6),
                "lon": round(z["lon"], 6),
            }
        )
        print("sz", z["name"])
    for item in INDIES_PASS2:
        if not in_bbox(item["lat"], item["lon"]):
            print("skip bbox", item["name"])
            continue
        rows.append(
            {
                "id": slug_id("la", item["name"], item["city"]),
                "name": item["name"],
                "venueType": "indoor_play_center",
                "areaLabel": f"{item['city']} · {item['street']}",
                "lat": round(item["lat"], 6),
                "lon": round(item["lon"], 6),
            }
        )
        print("indie", item["name"])
    rows = dedupe(rows)
    write_sql(rows)
    after = {r["id"] for r in rows}
    print("added", len(after - before), "total", len(rows))


if __name__ == "__main__":
    main()
