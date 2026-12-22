"""
Extract the Bharatiya Nyaya Sanhita, 2023 (Gazette of India, No. 45 of 2023) into the
app's JSON schema, and attach the IPC <-> BNS correspondence to both bns.json and ipc.json.

Run after extract_ipc.py and parse_bns_ipc_table.py.
"""
from __future__ import annotations

import json
import re
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

import fitz

sys.path.insert(0, str(Path(__file__).resolve().parent))
from plain_language import build_simple_summary  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
PDF_PATH = ROOT / "sources" / "bns-gazette.pdf"
MAP_PATH = ROOT / "scripts" / "data" / "bns_ipc_map.json"
OUT_PATH = ROOT / "web" / "public" / "data" / "bns.json"
IPC_PATH = ROOT / "web" / "public" / "data" / "ipc.json"

TOTAL_SECTIONS = 358
MAIN_X = (112, 484)  # main text column; margin notes (section titles) sit outside it
SECTION_START = re.compile(r"^(\d{1,3})\.\s*(?=[A-Z(“\"])")
CHAPTER = re.compile(r"^CHAPTER\s+([IVXLC]+)$")
ACT_REF = re.compile(r"^\d+ of \d{4}\.?$")


@dataclass
class Block:
    page: int
    x0: float
    y0: float
    y1: float
    text: str

    @property
    def main(self) -> bool:
        return MAIN_X[0] <= self.x0 <= MAIN_X[1]


@dataclass
class Entry:
    id: str
    number: str
    title: str
    partId: str
    partTitle: str
    officialText: str
    simpleText: str
    status: str
    explainerReviewed: bool
    correspondsTo: list[str] = field(default_factory=list)
    isNew: bool = False


def load_blocks(doc: fitz.Document) -> list[Block]:
    """Every text line with its position (a PDF block may hold several sections, and
    margin notes of neighbouring sections are sometimes merged into one block)."""
    blocks: list[Block] = []
    last = doc.page_count - 1

    def keep(pno: int, y0: float) -> bool:
        if pno == 0 and y0 < 540:  # Gazette masthead
            return False
        if pno == last and y0 > 715:  # printer's line / digital signature
            return False
        return True

    for pno, page in enumerate(doc):
        for b in page.get_text("dict")["blocks"]:
            for line in b.get("lines", []):
                x0, y0, _x1, y1 = line["bbox"]
                text = "".join(sp["text"] for sp in line["spans"]).strip()
                if text and keep(pno, y0):
                    blocks.append(Block(pno, x0, y0, y1, text))
    blocks.sort(key=lambda b: (b.page, b.y0, b.x0))
    return blocks


def clean(text: str) -> str:
    text = re.sub(r"-\n(?=[a-z])", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    return re.sub(r" ([,;.])", r"\1", text)


def margin_title(blocks: list[Block], start: Block) -> str:
    """Margin-note lines from the section's first line down to the first line ending
    with a full stop (titles in the Gazette always end with one)."""
    lines = [
        b for b in blocks
        if b.page == start.page and not b.main and b.y0 >= start.y0 - 6 and not ACT_REF.match(b.text)
    ]
    out: list[str] = []
    for b in lines:
        if not out and b.y0 > start.y0 + 30:
            break
        out.append(b.text)
        if b.text.endswith("."):
            break
    return clean(" ".join(out)).rstrip(".")


def main() -> None:
    doc = fitz.open(PDF_PATH)
    blocks = load_blocks(doc)
    corr = json.loads(MAP_PATH.read_text(encoding="utf-8"))
    bns_to_ipc: dict[str, list[str]] = corr["bnsToIpc"]
    new_in_bns = set(corr["newInBns"])

    entries: list[Entry] = []
    parts: list[dict] = []
    chapter = ("chapter-i", "I", "Preliminary")
    pending_chapter: str | None = None
    expected = 1
    current: Entry | None = None
    texts: list[str] = []

    def flush() -> None:
        if current is not None:
            current.officialText = clean(" ".join(texts))

    main_blocks = [b for b in blocks if b.main]
    for b in main_blocks:
        if CHAPTER.match(b.text):
            pending_chapter = CHAPTER.match(b.text).group(1)
            continue
        if pending_chapter:
            title = clean(b.text).title().replace(" Of ", " of ").replace(" And ", " and ").replace(" To ", " to ")
            chapter = (f"chapter-{pending_chapter.lower()}", pending_chapter, title)
            parts.append({"id": chapter[0], "number": chapter[1], "title": chapter[2]})
            pending_chapter = None
            continue
        m = SECTION_START.match(b.text)
        if m and int(m.group(1)) == expected:
            flush()
            num = m.group(1)
            current = Entry(
                id=f"section-{num}",
                number=num,
                title=margin_title(blocks, b),
                partId=chapter[0],
                partTitle=chapter[2],
                officialText="",
                simpleText="",
                status="active",
                explainerReviewed=False,
                correspondsTo=bns_to_ipc.get(num, []),
                isNew=num in new_in_bns,
            )
            entries.append(current)
            texts = [b.text]
            expected += 1
            continue
        if current is None:
            continue
        # centred sub-headings ("Of theft") are structure, not section text
        if b.x0 > 180 and len(b.text) < 80 and re.match(r"^Of [a-z]", b.text) and not b.text.endswith((",", ";")):
            continue
        texts.append(b.text)
    flush()

    for e in entries:
        e.simpleText = build_simple_summary(
            e.officialText, e.title, unit_label="Section", number=e.number, status=e.status,
            inline_heading=False,
        )

    preamble = Entry(
        id="preamble",
        number="",
        title="Preamble",
        partId="preamble",
        partTitle="Preamble",
        officialText=(
            "THE BHARATIYA NYAYA SANHITA, 2023 (NO. 45 OF 2023) [25th December, 2023.] An Act to "
            "consolidate and amend the provisions relating to offences and for matters connected "
            "therewith or incidental thereto."
        ),
        simpleText=(
            "The Bharatiya Nyaya Sanhita (BNS) is India's main criminal code. It replaced the "
            "Indian Penal Code from 1 July 2024, keeping most offences but renumbering them, "
            "adding new ones (such as organised crime, terrorism and mob lynching) and removing "
            "others (such as sedition and adultery)."
        ),
        status="active",
        explainerReviewed=True,
    )

    payload = {
        "meta": {
            "source": PDF_PATH.name,
            "asOn": "25th December 2023 (in force from 1 July 2024)",
            "editionNote": "Plain-language summaries are automatically generated drafts for learning; always rely on the official text.",
            "lawName": "Bharatiya Nyaya Sanhita",
            "unitLabel": "Section",
            "partLabel": "Chapter",
            "actNumber": "45 OF 2023",
            "correspondsLaw": "ipc",
            "correspondenceSource": corr["source"],
        },
        "parts": [{"id": "preamble", "number": "", "title": "Preamble"}] + parts,
        "articles": [asdict(preamble)] + [asdict(e) for e in entries],
    }
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"BNS: {len(entries)} of {TOTAL_SECTIONS} sections, {len(parts)} chapters")

    # Reverse map onto the IPC data.
    ipc = json.loads(IPC_PATH.read_text(encoding="utf-8"))
    ipc_to_bns: dict[str, list[str]] = {}
    for bns, ipcs in bns_to_ipc.items():
        for n in ipcs:
            ipc_to_bns.setdefault(n, []).append(bns)
    deleted = set(corr["deletedIpc"])
    for a in ipc["articles"]:
        a["correspondsTo"] = sorted(ipc_to_bns.get(a["number"], []), key=int)
        a["droppedInSuccessor"] = a["number"] in deleted
    ipc["meta"]["correspondsLaw"] = "bns"
    ipc["meta"]["correspondenceSource"] = corr["source"]
    IPC_PATH.write_text(json.dumps(ipc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"IPC: linked {sum(1 for a in ipc['articles'] if a['correspondsTo'])} sections to BNS")


if __name__ == "__main__":
    main()
