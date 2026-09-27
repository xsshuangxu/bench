#!/usr/bin/env python3
"""Merge official Sky Zone geo + Nominatim retries into la_indoor_operator.sql."""

from __future__ import annotations

import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from la_indoor import (  # noqa: E402
    SQL,
    city_from_address,
    dedupe,
    in_bbox,
    nominatim,
    slug_id,
    street_from_address,
    write_sql,
)

EXISTING_IDS = {
    ("big air trampoline park corona", "corona"): "chain-bigair-corona",
    ("get air corona", "corona"): "chain-getair-corona",
    ("iplayology corona", "corona"): "chain-iplayology-corona",
    ("lol kids club ontario", "ontario"): "chain-lolkids-ontario",
    ("kids empire ontario", "ontario"): "chain-kidsempire-ontario",
    ("sky zone rancho cucamonga", "rancho cucamonga"): "chain-skyzone-rc",
}

SKYZONE = [
    {"name": "Sky Zone Torrance", "street": "1625 W 190th St", "city": "Gardena", "lat": 33.84949, "lon": -118.304},
    {"name": "Sky Zone Van Nuys", "street": "7741 Hayvenhurst Ave", "city": "Van Nuys", "lat": 34.21124, "lon": -118.493},
    {"name": "Sky Zone Cerritos", "street": "10755 South St", "city": "Cerritos", "lat": 33.85837, "lon": -118.107},
    {"name": "Sky Zone Huntington Beach", "street": "7777 Edinger Avenue", "city": "Huntington Beach", "lat": 33.731625, "lon": -117.994038},
    {"name": "Sky Zone Santa Ana", "street": "1411 Village Way", "city": "Santa Ana", "lat": 33.73087, "lon": -117.83491},
    {"name": "Sky Zone Santa Clarita", "street": "26573 Carl Boyer Dr", "city": "Santa Clarita", "lat": 34.416577, "lon": -118.508566},
    {"name": "Sky Zone Covina", "street": "1314 N Azusa Ave", "city": "Covina", "lat": 34.10321, "lon": -117.908},
    {"name": "Sky Zone Riverside", "street": "4031 Flat Rock Dr", "city": "Riverside", "lat": 33.90374, "lon": -117.494},
    {"name": "Sky Zone Temecula", "street": "26201 Ynez Road", "city": "Temecula", "lat": 33.525575, "lon": -117.162657},
    {"name": "Sky Zone Rancho Cucamonga", "street": "Foothill Boulevard", "city": "Rancho Cucamonga", "lat": 34.106399, "lon": -117.593108},
]

RETRY = [
    ("Billy Beez Anaheim", "Billy Beez, Anaheim, CA", "indoor_play_center"),
    ("Billy Beez Valencia", "Billy Beez, Valencia, CA", "indoor_play_center"),
    ("Scooter's Jungle Valencia", "Scooter's Jungle, Valencia, CA", "indoor_play_center"),
    ("My Lil' Town Granada Hills", "My Lil Town, Granada Hills, CA", "indoor_play_center"),
    ("Dream Big Children's Center Monrovia", "Dream Big Children's Center, Monrovia, CA", "indoor_play_center"),
    ("Kids Empire Pomona", "Kids Empire, Pomona, CA", "indoor_play_center"),
    ("Castle & Crown", "Castle and Crown, Burbank, CA", "indoor_play_center"),
    ("Pump It Up Van Nuys", "Pump It Up, Van Nuys, CA", "indoor_play_center"),
    ("Funzy Indoor Playground", "Funzy, Santa Clarita, CA", "indoor_play_center"),
    ("Enchanted Wonderland", "Enchanted Wonderland, Santa Clarita, CA", "indoor_play_center"),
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
    for z in SKYZONE:
        if not in_bbox(z["lat"], z["lon"]):
            print("sz bbox skip", z["name"], z["lat"], z["lon"])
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
    for name, query, kind in RETRY:
        geo = nominatim(query)
        if not geo:
            print("retry miss", name)
            continue
        lat, lon = geo
        if not in_bbox(lat, lon):
            print("retry bbox", name, lat, lon)
            continue
        city = city_from_address(query) if ", CA" in query else query.split(",")[-2].strip()
        rows.append(
            {
                "id": slug_id("la", name, city),
                "name": name,
                "venueType": kind,
                "areaLabel": f"{city} · {street_from_address(query)}",
                "lat": round(lat, 6),
                "lon": round(lon, 6),
            }
        )
        print("retry", name, lat, lon)
        time.sleep(0.1)
    for row in rows:
        city = row["areaLabel"].split("·")[0].strip()
        key = (row["name"].casefold(), city.casefold())
        if key in EXISTING_IDS:
            row["id"] = EXISTING_IDS[key]
    rows = dedupe(rows)
    write_sql(rows)


if __name__ == "__main__":
    main()
