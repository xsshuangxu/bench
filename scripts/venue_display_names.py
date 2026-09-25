"""Honest playground titles. Official / park names stay; streets become locators."""

from __future__ import annotations

import re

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


def rewrite_osm_name(name: str) -> str:
    raw = name.strip()
    if not raw:
        return "Playground"
    if raw.startswith("Playground · "):
        return raw
    num_m = TRAILING_NUM.search(raw)
    suffix = f" ({num_m.group(1)})" if num_m else ""
    base = TRAILING_NUM.sub("", raw)
    base = re.sub(r"\s+Playground$", "", base, flags=re.I).strip()
    if not base:
        return raw
    if OFFICIAL.search(base) or not STREET_TAIL.search(base):
        return raw
    return f"Playground · {base}{suffix}"


def street_title(primary: str, cross: str | None = None) -> str:
    street = primary.strip()
    if not street:
        return "Playground"
    if cross and cross.strip() and cross.strip().lower() != street.lower():
        return f"Playground · {street} & {cross.strip()}"
    return f"Playground · {street}"
