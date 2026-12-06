#!/usr/bin/env python3
"""Builds src/features/region/au-places.json from GeoNames' Australian postcode file.

Usage: python3 scripts/build-au-places.py path/to/AU.txt
Source: https://download.geonames.org/export/zip/AU.zip (GeoNames, CC BY 4.0).
Each row is [suburb, postcode, state, lat, lng], coordinates rounded to ~100 m.
"""
import json, os, sys

STATES = {"NSW", "VIC", "QLD", "SA", "WA", "TAS", "NT", "ACT"}
rows, seen = [], set()
with open(sys.argv[1], encoding="utf-8") as f:
    for line in f:
        c = line.rstrip("\n").split("\t")
        postcode, place, state, lat, lng = c[1], c[2].strip(), c[4], c[9], c[10]
        if state not in STATES or not postcode.isdigit() or len(postcode) != 4 or not lat or not lng:
            continue
        key = (place.lower(), postcode)
        if key in seen:
            continue
        seen.add(key)
        rows.append([place, postcode, state, round(float(lat), 3), round(float(lng), 3)])
rows.sort(key=lambda r: (r[0].lower(), r[1]))
out = os.path.join(os.path.dirname(__file__), "..", "src", "features", "region", "au-places.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
print(f"{len(rows)} places -> {os.path.normpath(out)}")
