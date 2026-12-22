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
    "ipc.json": {"min_units": 565, "parts": 23, "must_have": ["17", "96", "120B", "124A", "302", "375", "420", "511"]},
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


def main() -> int:
    failed = False
    for name, rules in EXPECT.items():
        errs = check(name, rules)
        print(f"{name}: {'OK' if not errs else f'{len(errs)} problem(s)'}")
        for e in errs[:40]:
            print("  -", e)
        failed |= bool(errs)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
