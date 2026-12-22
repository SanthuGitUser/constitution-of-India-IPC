"""
Extract the new criminal laws from their Gazette of India copies into the app's JSON
schema, and attach the old-law <-> new-law correspondence to both JSON files:

  BNS  (Bharatiya Nyaya Sanhita, Act 45 of 2023)          <-> IPC
  BNSS (Bharatiya Nagarik Suraksha Sanhita, Act 46 of 2023) <-> CrPC
  BSA  (Bharatiya Sakshya Adhiniyam, Act 47 of 2023)       <-> Indian Evidence Act

Run after extract_ipc.py, extract_crpc.py, extract_iea.py and parse_correspondence.py.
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
DATA = ROOT / "web" / "public" / "data"
MAIN_X = (112, 484)  # main text column; margin notes (section titles) sit outside it
SECTION_START = re.compile(r"^(\d{1,3})\.\s*(?=[A-Z(“\"])")
CHAPTER = re.compile(r"^CHAPTER\s+([IVXLC]+)$")
ACT_REF = re.compile(r"^\d+ of \d{4}\.?$")


@dataclass
class SanhitaConfig:
    key: str            # "bns"
    old_key: str        # "ipc"
    pdf: Path
    map_file: Path
    total: int
    masthead_y: float   # page 0: Gazette masthead above this
    meta: dict
    preamble_official: str
    preamble_simple: str

    @property
    def label(self) -> str:
        return self.key.upper()


EDITION_NOTE = (
    "Plain-language summaries are automatically generated drafts for learning; "
    "always rely on the official text."
)

LAWS = [
    SanhitaConfig(
        key="bns",
        old_key="ipc",
        pdf=ROOT / "sources" / "bns-gazette.pdf",
        map_file=ROOT / "scripts" / "data" / "bns_ipc_map.json",
        total=358,
        masthead_y=540,
        meta={
            "lawName": "Bharatiya Nyaya Sanhita",
            "asOn": "25th December 2023 (in force from 1 July 2024)",
            "actNumber": "45 OF 2023",
        },
        preamble_official=(
            "THE BHARATIYA NYAYA SANHITA, 2023 (NO. 45 OF 2023) [25th December, 2023.] An Act to "
            "consolidate and amend the provisions relating to offences and for matters connected "
            "therewith or incidental thereto."
        ),
        preamble_simple=(
            "The Bharatiya Nyaya Sanhita (BNS) is India's main criminal code. It replaced the "
            "Indian Penal Code from 1 July 2024, keeping most offences but renumbering them, "
            "adding new ones (such as organised crime, terrorism and mob lynching) and removing "
            "others (such as sedition and adultery)."
        ),
    ),
    SanhitaConfig(
        key="bnss",
        old_key="crpc",
        pdf=ROOT / "sources" / "bnss-gazette.pdf",
        map_file=ROOT / "scripts" / "data" / "bnss_crpc_map.json",
        total=531,
        masthead_y=500,
        meta={
            "lawName": "Bharatiya Nagarik Suraksha Sanhita",
            "asOn": "25th December 2023 (in force from 1 July 2024)",
            "actNumber": "46 OF 2023",
        },
        preamble_official=(
            "THE BHARATIYA NAGARIK SURAKSHA SANHITA, 2023 (NO. 46 OF 2023) [25th December, 2023.] "
            "An Act to consolidate and amend the law relating to Criminal Procedure."
        ),
        preamble_simple=(
            "The Bharatiya Nagarik Suraksha Sanhita (BNSS) sets out how criminal cases run in "
            "India: registering an FIR, investigation, arrest, bail, trial, appeal and sentence. "
            "It replaced the Code of Criminal Procedure from 1 July 2024, adding time limits, "
            "electronic records and hearings, and forensic investigation for serious offences."
        ),
    ),
    SanhitaConfig(
        key="bsa",
        old_key="iea",
        pdf=ROOT / "sources" / "bsa-gazette.pdf",
        map_file=ROOT / "scripts" / "data" / "bsa_iea_map.json",
        total=170,
        masthead_y=540,
        meta={
            "lawName": "Bharatiya Sakshya Adhiniyam",
            "asOn": "25th December 2023 (in force from 1 July 2024)",
            "actNumber": "47 OF 2023",
        },
        preamble_official=(
            "THE BHARATIYA SAKSHYA ADHINIYAM, 2023 (NO. 47 OF 2023) [25th December, 2023.] "
            "An Act to consolidate and to provide for general rules and principles of evidence "
            "for fair trial."
        ),
        preamble_simple=(
            "The Bharatiya Sakshya Adhiniyam (BSA) sets the rules of evidence in Indian courts: "
            "which facts are relevant, how they are proved, who must prove them and how "
            "witnesses are examined. It replaced the Indian Evidence Act from 1 July 2024 and "
            "treats electronic and digital records as documents."
        ),
    ),
]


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


def load_blocks(doc: fitz.Document, masthead_y: float) -> list[Block]:
    """Every text line with its position (a PDF block may hold several sections, and
    margin notes of neighbouring sections are sometimes merged into one block)."""
    blocks: list[Block] = []
    last = doc.page_count - 1

    def keep(pno: int, y0: float) -> bool:
        if pno == 0 and y0 < masthead_y:  # Gazette masthead
            return False
        if y0 < 80:  # running page header ("SEC. 1] THE GAZETTE OF INDIA ...")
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


def build(cfg: SanhitaConfig) -> None:
    doc = fitz.open(cfg.pdf)
    blocks = load_blocks(doc, cfg.masthead_y)
    corr = json.loads(cfg.map_file.read_text(encoding="utf-8"))
    bns_to_ipc: dict[str, list[str]] = corr["newToOld"]
    new_in_bns = set(corr["newInLaw"])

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
        if expected > cfg.total and re.match(r"^THE (\w+ )?SCHEDULE", b.text):
            break  # Schedules (forms, classification of offences) follow the last section
        if re.fullmatch(r"PART [IVX]+", b.text):
            continue  # BSA groups chapters into Parts; chapters are the unit shown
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
        officialText=cfg.preamble_official,
        simpleText=cfg.preamble_simple,
        status="active",
        explainerReviewed=True,
    )

    payload = {
        "meta": {
            "source": cfg.pdf.name,
            "editionNote": EDITION_NOTE,
            "unitLabel": "Section",
            "partLabel": "Chapter",
            **cfg.meta,
            "correspondsLaw": cfg.old_key,
            "correspondenceSource": corr["source"],
        },
        "parts": [{"id": "preamble", "number": "", "title": "Preamble"}] + parts,
        "articles": [asdict(preamble)] + [asdict(e) for e in entries],
    }
    (DATA / f"{cfg.key}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{cfg.label}: {len(entries)} of {cfg.total} sections, {len(parts)} chapters")

    # Reverse map onto the old law's data.
    old_path = DATA / f"{cfg.old_key}.json"
    old = json.loads(old_path.read_text(encoding="utf-8"))
    old_to_new: dict[str, list[str]] = {}
    for new_n, olds in bns_to_ipc.items():
        for n in olds:
            old_to_new.setdefault(n, []).append(new_n)
    deleted = set(corr["deletedOld"])
    for a in old["articles"]:
        a["correspondsTo"] = sorted(set(old_to_new.get(a["number"], [])), key=int)
        a["droppedInSuccessor"] = a["number"] in deleted
    old["meta"]["correspondsLaw"] = cfg.key
    old["meta"]["correspondenceSource"] = corr["source"]
    old_path.write_text(json.dumps(old, ensure_ascii=False, indent=2), encoding="utf-8")
    linked = sum(1 for a in old["articles"] if a["correspondsTo"])
    print(f"{cfg.old_key.upper()}: linked {linked} sections to {cfg.label}")


def main() -> None:
    for cfg in LAWS:
        build(cfg)


if __name__ == "__main__":
    main()
