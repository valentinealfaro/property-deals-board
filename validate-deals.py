#!/usr/bin/env python3
"""Validates deals.json before a sweep update is pushed.
Run: python3 validate-deals.py  (exit 0 = OK)"""
import json, re, sys

d = json.load(open("deals.json"))
deals = d["deals"]
ids = [x["id"] for x in deals]
assert len(ids) == len(set(ids)), "duplicate deal ids"
areas = {"lawton", "okc", "ntx"}
req = ["id", "address", "city", "area", "price", "source", "notes", "flags", "sweep"]
for x in deals:
    for k in req:
        assert k in x, f"{x.get('id')}: missing {k}"
    assert x["area"] in areas, f"{x['id']}: bad area {x['area']}"
    assert isinstance(x["flags"], list), f"{x['id']}: flags must be a list"
    # optional machine-readable deadline (overrides parsing of the free-text "deadline")
    if x.get("deadlineDate") is not None:
        assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(x["deadlineDate"])), f"{x['id']}: deadlineDate must be YYYY-MM-DD"
print(f"OK — {len(deals)} deals, latestSweep={d.get('latestSweep')}, updated={d.get('updated')}")
