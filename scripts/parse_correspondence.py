"""Parse old-law <-> new-law corresponding section tables published by Uttar Pradesh Police
(uppolice.gov.in, "Three New Major Acts"). Left column = new law, right column = old law.

  sources/bns-ipc-comparative.pdf   -> scripts/data/bns_ipc_map.json
  sources/bnss-crpc-comparative.pdf -> scripts/data/bnss_crpc_map.json
  sources/bsa-iea-comparative.pdf   -> scripts/data/bsa_iea_map.json

Output: {"source", "newToOld": {"103": ["302"], ...}, "newInLaw": [...], "deletedOld": [...]}
"""
from __future__ import annotations

import json
import re
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parents[1]
SPLIT_X = 288

# New-law rows: "103. Murder", a bare "29." (justified text split per word) or a sub-section row "120(1)"
BNS_START = re.compile(r"^(\d{1,3})(?:\.(?:\s+\S|\s*$)|\(\d+\))")
# Old-law rows: "302.", "41A.", "171-I.", "228A (3)"
OLD_START = re.compile(r"^(\d{1,3}(?:[A-Z]{0,2}|-I))(?:\.(?:\s*\S|\s*$)|\s*\(\d+\)|\s+(?=[A-Z][a-z]))")
# Old-law number merged into the new-law cell: "312. Language of record.  277. La..."
MERGED_OLD = re.compile(r"(?:\s{2,}|\.\s+)(\d{1,3}[A-Z]{0,2})\.\s+[A-Z]")

TABLES = [
    {
        "pdf": "bns-ipc-comparative.pdf",
        "out": "bns_ipc_map.json",
        "source": "Corresponding Section Table of Bharatiya Nyaya Sanhita 2023 (BNS), Uttar Pradesh Police",
        # Rows where the PDF merges both columns into one text line (old-law number read
        # off that line by hand): new section -> old sections.
        "merged_rows": {"60": ["120"], "97": ["369"], "230": ["194"], "245": ["208"]},
    },
    {
        "pdf": "bnss-crpc-comparative.pdf",
        "out": "bnss_crpc_map.json",
        "source": "Corresponding Section Table of BNSS with Repealed Act (CrPC), Uttar Pradesh Police",
        "merged_rows": {"39": ["42"]},
    },
    {
        "pdf": "bsa-iea-comparative.pdf",
        "out": "bsa_iea_map.json",
        "source": "Corresponding Section Table of BSA with Repealed Act (Indian Evidence Act), Uttar Pradesh Police",
        "merged_rows": {},
    },
]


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


def parse(pdf: Path, source: str, merged_rows: dict[str, list[str]]) -> dict:
    doc = fitz.open(pdf)
    bns_to_ipc: dict[str, list[str]] = {}
    new_in_bns: list[str] = []
    deleted_ipc: list[str] = []
    current: str | None = None
    expected = 1

    for page in doc:
        lines = page_lines(page)
        # 1) new-law row starts on this page (in order: only the next number or a small
        #    jump is accepted, so wrapped text such as "29." inside a title is ignored)
        starts: list[tuple[float, str]] = []
        for y, col, text in lines:
            m = BNS_START.match(text) if col == "L" else None
            if m and expected <= int(m.group(1)) <= expected + 3:
                starts.append((y, m.group(1)))
                merged = MERGED_OLD.search(text[m.end():])
                if merged:
                    bns_to_ipc.setdefault(m.group(1), []).append(merged.group(1))
                expected = int(m.group(1)) + 1
                bns_to_ipc.setdefault(m.group(1), [])
        # 2) each right-column line belongs to the latest row starting at or above it;
        #    the two columns of one row can differ by a fraction of a point in y
        carried = current
        for y, col, text in lines:
            if col != "R":
                continue
            owner = carried
            for sy, num in starts:
                if sy <= y + 4:
                    owner = num
                else:
                    break
            if owner is None:
                continue
            if re.match(r"New [Ss]ection", text):
                if owner not in new_in_bns:
                    new_in_bns.append(owner)
                continue
            m = OLD_START.match(text)
            if m:
                num = m.group(1)
                if num not in bns_to_ipc[owner]:
                    bns_to_ipc[owner].append(num)
        if starts:
            current = starts[-1][1]

    # "Deleted" rows list an IPC section that has no BNS counterpart; they appear in the
    # right column next to the word "Deleted" in the left. Recover them by line pairing.
    for page in doc:
        lines = page_lines(page)
        for y, col, text in lines:
            if col != "L" or not text.lower().startswith("deleted"):
                continue
            right = [(abs(y2 - y), t2) for y2, c2, t2 in lines if c2 == "R" and OLD_START.match(t2)]
            if right:
                dy, t2 = min(right)
                if dy < 14:
                    deleted_ipc.append(OLD_START.match(t2).group(1))
    for k, v in merged_rows.items():
        if not bns_to_ipc.get(k):
            bns_to_ipc[k] = list(v)
    # an IPC number flagged as deleted must not stay attached to a BNS section
    for k, v in bns_to_ipc.items():
        bns_to_ipc[k] = [n for n in v if n not in deleted_ipc]
    return {
        "source": source,
        "newToOld": bns_to_ipc,
        "newInLaw": new_in_bns,
        "deletedOld": sorted(set(deleted_ipc), key=lambda s: (int(re.match(r"\d+", s).group()), s)),
    }


def main() -> None:
    for t in TABLES:
        data = parse(ROOT / "sources" / t["pdf"], t["source"], t["merged_rows"])
        out = ROOT / "scripts" / "data" / t["out"]
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(data, indent=1), encoding="utf-8")
        m = data["newToOld"]
        print(f"{t['out']}: {len(m)} new-law sections, {sum(1 for v in m.values() if v)} linked, "
              f"{len(data['newInLaw'])} new, deleted old: {data['deletedOld']}")


if __name__ == "__main__":
    main()
