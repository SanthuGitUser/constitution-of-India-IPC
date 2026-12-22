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
    "bns.json": {"min_units": 358, "parts": 20, "must_have": ["1", "4", "63", "103", "111", "113", "152", "303", "318", "356", "358"]},
}
JUNK = re.compile(r"\d\*{3}|STATE AMENDMENT")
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
        if a["status"] not in {"active", "omitted"}:
            errs.append(f"{label}: bad status")
    return errs


# Known pairs from the official correspondence (IPC -> BNS).
KNOWN_PAIRS = {"302": "103", "304B": "80", "375": "63", "378": "303", "420": "318", "499": "356", "498A": "85", "121": "147"}


def check_correspondence() -> list[str]:
    errs: list[str] = []
    ipc = json.loads((DATA / "ipc.json").read_text(encoding="utf-8"))
    bns = json.loads((DATA / "bns.json").read_text(encoding="utf-8"))
    ipc_by = {a["number"]: a for a in ipc["articles"] if a["number"]}
    bns_by = {a["number"]: a for a in bns["articles"] if a["number"]}
    for a in bns_by.values():
        for n in a.get("correspondsTo", []):
            if n not in ipc_by:
                errs.append(f"BNS {a['number']} -> unknown IPC {n}")
            elif a["number"] not in ipc_by[n].get("correspondsTo", []):
                errs.append(f"BNS {a['number']} -> IPC {n} not mirrored")
        if not a.get("correspondsTo") and not a.get("isNew"):
            errs.append(f"BNS {a['number']}: no IPC link and not marked new")
    for ipc_n, bns_n in KNOWN_PAIRS.items():
        if bns_n not in ipc_by.get(ipc_n, {}).get("correspondsTo", []):
            errs.append(f"expected IPC {ipc_n} -> BNS {bns_n}")
    for n in ["124A", "377", "497", "309"]:
        if not ipc_by[n].get("droppedInSuccessor"):
            errs.append(f"IPC {n} should be marked as dropped in the BNS")
    return errs


def main() -> int:
    failed = False
    results = [(name, check(name, rules)) for name, rules in EXPECT.items()]
    results.append(("IPC<->BNS correspondence", check_correspondence()))
    for name, errs in results:
        print(f"{name}: {'OK' if not errs else f'{len(errs)} problem(s)'}")
        for e in errs[:40]:
            print("  -", e)
        failed |= bool(errs)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
