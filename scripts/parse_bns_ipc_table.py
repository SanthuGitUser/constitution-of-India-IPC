"""Parse the BNS<->IPC correspondence table (sources/bns-ipc-comparative.pdf).

Source: "Corresponding Section Table of Bharatiya Nyaya Sanhita 2023 (BNS)",
published by Uttar Pradesh Police (uppolice.gov.in). Left column = BNS, right = IPC.
Writes scripts/data/bns_ipc_map.json: {"bnsToIpc": {"103": ["302"], ...}, "newInBns": [...], "deletedIpc": [...]}
"""
from __future__ import annotations

import json
import re
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parents[1]
PDF = ROOT / "sources" / "bns-ipc-comparative.pdf"
OUT = ROOT / "scripts" / "data" / "bns_ipc_map.json"
SPLIT_X = 288

# "103. Murder", a bare "29." (justified text split per word) or a sub-section row "120(1)"
BNS_START = re.compile(r"^(\d{1,3})(?:\.(?:\s+\S|\s*$)|\(\d+\))")
IPC_START = re.compile(r"^(\d{1,3}(?:[A-Z]{0,2}|-I))(?:\.(?:\s*\S|\s*$)|\s*\(\d+\))")

# Rows where the PDF merges both columns into a single text line (IPC number read
# off the same line by hand): BNS section -> IPC sections.
MERGED_ROWS = {"60": ["120"], "97": ["369"], "230": ["194"], "245": ["208"]}


def page_lines(page: fitz.Page) -> list[tuple[float, str, str]]:
    """(y, column, text) for each text line, column 'L' or 'R'."""
    out = []
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            text = "".join(s["text"] for s in line["spans"]).strip()
            if not text:
                continue
            x0, y0 = line["bbox"][0], line["bbox"][1]
            out.append((y0, "L" if x0 < SPLIT_X else "R", text))
    out.sort(key=lambda t: (t[0], t[1]))
    return out


def parse() -> dict:
    doc = fitz.open(PDF)
    bns_to_ipc: dict[str, list[str]] = {}
    new_in_bns: list[str] = []
    deleted_ipc: list[str] = []
    current: str | None = None
    expected = 1

    for page in doc:
        for _y, col, text in page_lines(page):
            if col == "L":
                m = BNS_START.match(text)
                # BNS sections are numbered 1..358 without letters, in order: only
                # accept the next number (or a small jump) so wrapped text is ignored.
                if m and expected <= int(m.group(1)) <= expected + 3:
                    current = m.group(1)
                    expected = int(current) + 1
                    bns_to_ipc.setdefault(current, [])
                    continue
                if text.startswith("Deleted") or text.startswith("New Section"):
                    pass
            else:
                if current is None:
                    continue
                if text.startswith("New Section") or text.startswith("New section"):
                    if current not in new_in_bns:
                        new_in_bns.append(current)
                    continue
                m = IPC_START.match(text)
                if m:
                    num = m.group(1)
                    if num not in bns_to_ipc[current]:
                        bns_to_ipc[current].append(num)

    # "Deleted" rows list an IPC section that has no BNS counterpart; they appear in the
    # right column next to the word "Deleted" in the left. Recover them by line pairing.
    for page in doc:
        lines = page_lines(page)
        for y, col, text in lines:
            if col != "L" or not text.startswith("Deleted"):
                continue
            right = [(abs(y2 - y), t2) for y2, c2, t2 in lines if c2 == "R" and IPC_START.match(t2)]
            if right:
                dy, t2 = min(right)
                if dy < 14:
                    deleted_ipc.append(IPC_START.match(t2).group(1))
    for k, v in MERGED_ROWS.items():
        if not bns_to_ipc.get(k):
            bns_to_ipc[k] = list(v)
    # an IPC number flagged as deleted must not stay attached to a BNS section
    for k, v in bns_to_ipc.items():
        bns_to_ipc[k] = [n for n in v if n not in deleted_ipc]
    return {
        "source": "Corresponding Section Table of Bharatiya Nyaya Sanhita 2023 (BNS), Uttar Pradesh Police",
        "bnsToIpc": bns_to_ipc,
        "newInBns": new_in_bns,
        "deletedIpc": sorted(set(deleted_ipc), key=lambda s: (int(re.match(r"\d+", s).group()), s)),
    }


def main() -> None:
    data = parse()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, indent=1), encoding="utf-8")
    m = data["bnsToIpc"]
    print(f"BNS sections: {len(m)}, with IPC links: {sum(1 for v in m.values() if v)}, "
          f"new: {len(data['newInBns'])}, deleted IPC: {data['deletedIpc']}")


if __name__ == "__main__":
    main()
