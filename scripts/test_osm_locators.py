#!/usr/bin/env python3
"""Unit tests for OSM locator gates — no network."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from osm_locators import display_area, display_name, pick_locator, polygon_area_m2, primary_street


def way(oid: str, tags: dict, pts: list[tuple[float, float]]):
    clat = sum(p[0] for p in pts) / len(pts)
    clon = sum(p[1] for p in pts) / len(pts)
    return {
        "id": oid,
        "osmId": f"way/{oid}",
        "tags": tags,
        "pts": pts,
        "clat": clat,
        "clon": clon,
    }


# ~11m per 0.0001 deg lat; lon at 34N ≈ 9m per 0.0001
LAT, LON = 34.108701, -117.521241


def offset(dn_m: float, de_m: float) -> tuple[float, float]:
    return LAT + dn_m / 111320.0, LON + de_m / (111320.0 * 0.83)


class LocatorTests(unittest.TestCase):
    def test_primary_street_strips_number_and_existing_cross(self):
        self.assertEqual(primary_street("Playground · Garcia Drive (2)"), "Garcia Drive")
        self.assertEqual(
            primary_street("Playground · Garcia Drive & Chablis Place"),
            "Garcia Drive",
        )
        self.assertIsNone(primary_street("Garcia Park Playground"))

    def test_cross_street_within_gate(self):
        p = offset(0, 0)
        garcia = way(
            "1",
            {"highway": "residential", "name": "Garcia Drive"},
            [offset(0, -20), offset(0, 20)],
        )
        chablis = way(
            "2",
            {"highway": "residential", "name": "Chablis Place"},
            [offset(30, -10), offset(30, 10)],
        )
        loc = pick_locator(p[0], p[1], "Garcia Drive", [garcia, chablis])
        self.assertEqual(loc["crossStreet"]["name"], "Chablis Place")
        self.assertLessEqual(loc["crossStreet"]["distanceM"], 100)
        self.assertEqual(display_name("Garcia Drive", loc), "Playground · Garcia Drive & Chablis Place")

    def test_cross_street_too_far_is_omitted(self):
        far = way(
            "2",
            {"highway": "residential", "name": "Too Far Court"},
            [offset(200, 0), offset(210, 0)],
        )
        loc = pick_locator(LAT, LON, "Garcia Drive", [far])
        self.assertIsNone(loc["crossStreet"])

    def test_private_pool_never_labels(self):
        pool = way(
            "9",
            {"leisure": "swimming_pool", "access": "private"},
            [offset(10, 0), offset(10, 8), offset(4, 8), offset(4, 0), offset(10, 0)],
        )
        loc = pick_locator(LAT, LON, "Garcia Drive", [pool])
        self.assertEqual(loc["amenities"], [])
        self.assertTrue(any("private" in str(s.get("reason")) for s in loc["skipped"]))

    def test_sports_centre_swimming_on_site_is_pool(self):
        centre = way(
            "11",
            {"leisure": "sports_centre", "sport": "swimming"},
            [offset(8, 0), offset(8, 20), offset(0, 20), offset(0, 0), offset(8, 0)],
        )
        loc = pick_locator(LAT, LON, "Logsdon Drive", [centre])
        self.assertEqual(loc["amenities"][0]["label"], "pool")
        self.assertEqual(loc["amenities"][0]["osmWay"], "way/11")

    def test_tiny_untagged_pool_skipped(self):
        # ~40 m² backyard rectangle
        tiny = way(
            "12",
            {"leisure": "swimming_pool"},
            [offset(5, 0), offset(5, 8), offset(0, 8), offset(0, 0), offset(5, 0)],
        )
        self.assertLess(polygon_area_m2(tiny["pts"]), 120)
        loc = pick_locator(LAT, LON, "Garcia Drive", [tiny])
        self.assertEqual(loc["amenities"], [])

    def test_named_park_within_gate(self):
        park = way(
            "20",
            {"leisure": "park", "name": "Garcia Park"},
            [offset(-20, -20), offset(-20, 40), offset(40, 40), offset(40, -20), offset(-20, -20)],
        )
        loc = pick_locator(LAT, LON, "Garcia Drive", [park])
        self.assertEqual(loc["namedPark"]["name"], "Garcia Park")
        area = display_area("Ontario", "Garcia Drive", loc, "Ontario · Eastside · Garcia Drive")
        self.assertIn("Garcia Park", area)
        self.assertIn("Eastside", area)

    def test_unnamed_park_not_used_as_name(self):
        park = way(
            "21",
            {"leisure": "park"},
            [offset(-10, -10), offset(-10, 10), offset(10, 10), offset(10, -10), offset(-10, -10)],
        )
        loc = pick_locator(LAT, LON, "Homecoming Circle", [park])
        self.assertIsNone(loc["namedPark"])

    def test_basketball_pitch_on_pad(self):
        pitch = way(
            "30",
            {"leisure": "pitch", "sport": "basketball"},
            [offset(8, 0), offset(8, 10), offset(0, 10), offset(0, 0), offset(8, 0)],
        )
        loc = pick_locator(LAT, LON, "Innovation Street", [pitch])
        self.assertEqual(loc["amenities"][0]["label"], "basketball court")

    def test_motorway_not_used_as_cross(self):
        freeway = way(
            "40",
            {"highway": "motorway", "name": "Corona Freeway"},
            [offset(20, -40), offset(20, 40)],
        )
        loc = pick_locator(LAT, LON, "Homecoming Circle", [freeway])
        self.assertIsNone(loc["crossStreet"])


class NearestRoadTests(unittest.TestCase):
    def test_unnamed_pad_takes_nearest_residential(self):
        from osm_locators import pick_nearest_named_road

        picked = pick_nearest_named_road(
            [
                (40.0, "Oak Street", "residential"),
                (90.0, "Pine Avenue", "residential"),
                (20.0, "Interstate 10", "motorway"),
            ]
        )
        self.assertIsNotNone(picked)
        assert picked is not None
        self.assertEqual(picked["name"], "Oak Street")
        self.assertEqual(picked["crossStreet"]["name"], "Pine Avenue")

    def test_road_beyond_100m_is_omitted(self):
        from osm_locators import pick_nearest_named_road

        self.assertIsNone(pick_nearest_named_road([(140.0, "Far Street", "residential")]))

    def test_primary_used_only_if_no_residential(self):
        from osm_locators import pick_nearest_named_road

        picked = pick_nearest_named_road([(80.0, "Main Street", "primary")])
        self.assertIsNotNone(picked)
        assert picked is not None
        self.assertEqual(picked["name"], "Main Street")
        self.assertIsNone(picked["crossStreet"])


if __name__ == "__main__":
    unittest.main()
