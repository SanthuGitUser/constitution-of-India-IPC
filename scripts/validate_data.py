"""Sanity-check the generated law JSON. Exits non-zero on any problem (used in CI).

Needs only the standard library, so it runs without the PDFs or PyMuPDF.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "web" / "public" / "data"

# Expected totals for the source editions in this repo (contents entries).
EXPECT = {
    "constitution.json": {"min_units": 495, "parts": 25, "must_have": ["14", "19", "21", "32", "243ZH", "370", "368"]},
    "ipc.json": {"min_units": 574, "parts": 23, "must_have": ["17", "96", "120B", "124A", "171-I", "302", "375", "376AB", "420", "511"]},
    "crpc.json": {"min_units": 534, "parts": 39, "must_have": ["41", "41A", "154", "161", "167", "437", "438", "482", "484"]},
    "bnss.json": {"min_units": 531, "parts": 39, "must_have": ["1", "35", "173", "176", "187", "480", "482", "528", "530", "531"]},
    "iea.json": {"min_units": 185, "parts": 11, "must_have": ["3", "24", "25", "27", "32", "45", "65B", "101", "118", "167"]},
    "bsa.json": {"min_units": 170, "parts": 12, "must_have": ["1", "2", "23", "26", "39", "63", "104", "124", "170"]},
    "bns.json": {"min_units": 358, "parts": 20, "must_have": ["1", "4", "63", "103", "111", "113", "152", "303", "318", "356", "358"]},
}
JUNK = re.compile(r"\d\*{3}|STATE AMENDMENT")
PAGE_HEADER = re.compile(r"GAZETTE OF INDIA EXTRAORDINARY|_{20,}")
MAX_OFFICIAL = 25_000


def check(name: str, rules: dict) -> list[str]:
    errs: list[str] = []
    data = json.loads((DATA / name).read_text(encoding="utf-8"))
    arts = data["articles"]
    numbered = [a for a in arts if a["number"]]
    nums = [a["number"] for a in numbered]

    if len(numbered) < rules["min_units"]:
        errs.append(f"only {len(numbered)} provisions (expected >= {rules['min_units']})")
    if len(set(nums)) != len(nums):
        errs.append("duplicate provision numbers")
    if len({a['id'] for a in arts}) != len(arts):
        errs.append("duplicate ids")
    chapters = [p for p in data["parts"] if p["id"] != "preamble"]
    if len(chapters) < rules["parts"]:
        errs.append(f"only {len(chapters)} parts/chapters (expected {rules['parts']})")
    part_ids = {p["id"] for p in data["parts"]}
    for n in rules["must_have"]:
        if n not in nums:
            errs.append(f"missing provision {n}")
    for a in arts:
        label = a["number"] or a["id"]
        if a["partId"] not in part_ids:
            errs.append(f"{label}: unknown partId {a['partId']}")
        if not a["simpleText"].strip() or not a["officialText"].strip():
            errs.append(f"{label}: empty text")
        if len(a["officialText"]) > MAX_OFFICIAL:
            errs.append(f"{label}: official text suspiciously long ({len(a['officialText'])})")
        if JUNK.search(a["simpleText"]):
            errs.append(f"{label}: footnote/amendment noise in summary")
        if a["number"] and PAGE_HEADER.search(a["officialText"]):
            errs.append(f"{label}: page header / rule leaked into official text")
        if a["status"] not in {"active", "omitted"}:
            errs.append(f"{label}: bad status")
    return errs


# Known pairs from the official correspondence tables (old -> new).
PAIRS = {
    ("ipc", "bns"): {
        "known": {"302": "103", "304B": "80", "375": "63", "378": "303", "420": "318",
                  "499": "356", "498A": "85", "121": "147"},
        "dropped": ["124A", "377", "497", "309"],
    },
    ("crpc", "bnss"): {
        "known": {"41": "35", "154": "173", "161": "180", "167": "187", "437": "480",
                  "438": "482", "439": "483", "482": "528", "484": "531"},
        "dropped": ["153", "355"],
    },
    ("iea", "bsa"): {
        "known": {"3": "2", "24": "22", "25": "23", "27": "23", "32": "26", "45": "39",
                  "65B": "63", "101": "104", "106": "109", "118": "124", "167": "169"},
        "dropped": ["166"],
    },
}


def check_correspondence(old_key: str, new_key: str, rules: dict) -> list[str]:
    errs: list[str] = []
    old = json.loads((DATA / f"{old_key}.json").read_text(encoding="utf-8"))
    new = json.loads((DATA / f"{new_key}.json").read_text(encoding="utf-8"))
    old_by = {a["number"]: a for a in old["articles"] if a["number"]}
    new_by = {a["number"]: a for a in new["articles"] if a["number"]}
    O, N = old_key.upper(), new_key.upper()
    for a in new_by.values():
        for n in a.get("correspondsTo", []):
            if n not in old_by:
                errs.append(f"{N} {a['number']} -> unknown {O} {n}")
            elif a["number"] not in old_by[n].get("correspondsTo", []):
                errs.append(f"{N} {a['number']} -> {O} {n} not mirrored")
        if not a.get("correspondsTo") and not a.get("isNew"):
            errs.append(f"{N} {a['number']}: no {O} link and not marked new")
    for o, n in rules["known"].items():
        if n not in old_by.get(o, {}).get("correspondsTo", []):
            errs.append(f"expected {O} {o} -> {N} {n}")
    for o in rules["dropped"]:
        if not old_by[o].get("droppedInSuccessor"):
            errs.append(f"{O} {o} should be marked as dropped in the {N}")
    return errs


def main() -> int:
    failed = False
    results = [(name, check(name, rules)) for name, rules in EXPECT.items()]
    for (o, n), rules in PAIRS.items():
        results.append((f"{o.upper()}<->{n.upper()} correspondence", check_correspondence(o, n, rules)))
    for name, errs in results:
        print(f"{name}: {'OK' if not errs else f'{len(errs)} problem(s)'}")
        for e in errs[:40]:
            print("  -", e)
        failed |= bool(errs)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
