#!/usr/bin/env python3
from venue_display_names import rewrite_osm_name, street_title


def test_official_kept() -> None:
    assert rewrite_osm_name("Harada Heritage Park Playground") == "Harada Heritage Park Playground"
    assert rewrite_osm_name("American Heroes Park") == "American Heroes Park"


def test_street_becomes_locator() -> None:
    assert rewrite_osm_name("Edison Avenue Playground") == "Playground · Edison Avenue"
    assert rewrite_osm_name("Playground · Edison Avenue") == "Playground · Edison Avenue"


def test_unnamed() -> None:
    assert rewrite_osm_name("") == "Playground"
    assert street_title("Edison Avenue") == "Playground · Edison Avenue"
    assert street_title("Edison Avenue", "Haven Avenue") == "Playground · Edison Avenue & Haven Avenue"


if __name__ == "__main__":
    test_official_kept()
    test_street_becomes_locator()
    test_unnamed()
    print("ok")
