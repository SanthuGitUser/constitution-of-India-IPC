"""
Extract English text from ipc-english.pdf into structured JSON (same schema as constitution).

The India Code PDF layout (arrangement of sections, then the body) is shared by other
Acts: `build(LawConfig)` is reused by extract_crpc.py.
"""
from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field
from pathlib import Path

import sys

import fitz

sys.path.insert(0, str(Path(__file__).resolve().parent))
from plain_language import build_simple_summary
from splitting import ordered_starts, title_matches

ROOT = Path(__file__).resolve().parents[1]
PDF_PATH = ROOT / "ipc-english.pdf"
OUT_PATH = ROOT / "web" / "public" / "data" / "ipc.json"

CHAPTER_LINE = re.compile(r"^CHAPTER\s+([IVXLC]+[A-Z]?|\d+)\b", re.I)
SECTION_LINE = re.compile(r"^(\d+(?:-I|[A-Z]{0,2}))\.\s*(.*)$")


def parse_arrangement(
    doc: fitz.Document, last_page: int = 13
) -> tuple[list[str], dict[str, str], dict[str, str]]:
    """Return section order, titles, and section -> chapter title."""
    order: list[str] = []
    titles: dict[str, str] = {}
    section_chapter: dict[str, str] = {}
    seen: set[str] = set()
    current_chapter = "Introduction"

    for page_idx in range(0, min(last_page, doc.page_count)):
        lines = [ln.strip() for ln in doc[page_idx].get_text("text").splitlines() if ln.strip()]
        idx = 0
        while idx < len(lines):
            line = lines[idx]
            if line.upper() in {"SECTIONS", "ARRANGEMENT OF SECTIONS", "PREAMBLE"}:
                idx += 1
                continue
            if line.startswith("THE INDIAN PENAL CODE") or line.startswith("THE CODE OF") or line.startswith("_"):
                idx += 1
                continue
            ch = CHAPTER_LINE.match(line)
            if ch:
                title_bits = [line]
                idx += 1
                while idx < len(lines) and not CHAPTER_LINE.match(lines[idx]):
                    if SECTION_LINE.match(lines[idx]) or lines[idx].upper() == "SECTIONS":
                        break
                    if lines[idx].upper() not in {"PREAMBLE"}:
                        title_bits.append(lines[idx])
                    idx += 1
                current_chapter = re.sub(r"\s+", " ", " ".join(title_bits))
                # drop mixed-case sub-heading ("... HUMAN BODY Of offences affecting life")
                current_chapter = re.sub(r"\s+Of [a-z][^A-Z]*$", "", current_chapter)
                current_chapter = current_chapter.replace("NAVYAND", "NAVY AND")
                current_chapter = re.sub(r"(CHAPTER [IVXLC]+ )OR ", r"\1OF ", current_chapter)
                continue

            m = SECTION_LINE.match(line)
            if m:
                num = m.group(1)
                rest = m.group(2).strip()
                title_parts = [rest] if rest else []
                idx += 1
                while idx < len(lines):
                    nxt = lines[idx]
                    if SECTION_LINE.match(nxt) or CHAPTER_LINE.match(nxt):
                        break
                    if nxt.upper() == "SECTIONS":
                        idx += 1
                        break
                    if re.match(r"^THE (\w+ )?SCHEDULE", nxt) or nxt.startswith("FORM NO"):
                        break
                    title_parts.append(nxt)
                    idx += 1
                title = re.sub(r"\s+", " ", " ".join(title_parts)).strip(" .")
                # drop a trailing sub-heading pulled in from the contents ("... . Of theft")
                title = re.sub(r"\.\s+Of [A-Za-z ,]+$", "", title).strip(" .")
                # contents sometimes list a section's Exceptions after its title (IPC 499)
                if len(title) > 150 and ". " in title:
                    title = title.split(". ", 1)[0]
                # ... and lettered sub-headings ("... nuisance. C.–Urgent cases of ...")
                title = re.sub(r"\.\s+[A-Z]\.\s*[–—-].*$", "", title).strip(" .")
                if num not in seen:
                    order.append(num)
                    seen.add(num)
                titles[num] = title
                section_chapter[num] = current_chapter
                continue
            idx += 1

    return order, titles, section_chapter


def find_body_start_page(doc: fitz.Document, marker: str = "Preamble.—", lo: int = 10, hi: int = 20) -> int:
    for i in range(lo, min(hi, doc.page_count)):
        text = doc[i].get_text("text")
        if "ACT NO." in text and marker in text:
            return i
    return lo + 3


def normalize(text: str) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r" \.", ".", text)
    return text


def is_section_anchor(body: str, anchor: int, num: str) -> bool:
    window = body[anchor : anchor + 280].lstrip()
    if not window.startswith(num + "."):
        return False
    if re.match(rf"{re.escape(num)}\.\s+\[", window):
        return True
    head = window[:220]
    if ".—" in head or ".\u2014" in head:
        return True
    if re.search(r"(?:\b(?:Omitted|Repealed)\b|\bRep\.\s)", head[:140]):
        return True
    return False


def find_section_start(body: str, num: str, search_from: int) -> int | None:
    pattern = re.compile(rf"(?:^|\n){re.escape(num)}\.\s+")
    pos = search_from
    while True:
        m = pattern.search(body, pos)
        if not m:
            return None
        anchor = m.start() + (1 if body[m.start()] == "\n" else 0)
        if is_section_anchor(body, anchor, num):
            return anchor
        pos = m.end()


def split_sections(body: str, order: list[str], titles: dict[str, str] | None = None) -> list[tuple[str, int, int]]:
    titles = titles or {}

    def accept(b: str, i: int, n: str) -> bool:
        return is_section_anchor(b, i, n) or title_matches(b, i, n, titles.get(n, ""))

    starts = ordered_starts(body, order, accept)

    end_limit = len(body)
    footnote_cut = body.find("\n\n\n\n")
    if footnote_cut == -1:
        for marker in ("\n1. Subs. by Act", "\n1. Ins. by Act"):
            idx = body.rfind(marker)
            if idx > len(body) * 0.85:
                end_limit = idx
                break

    if starts and end_limit <= starts[-1][1]:
        end_limit = len(body)  # footnote marker found before the last section: ignore it
    spans: list[tuple[str, int, int]] = []
    for idx, (num, start) in enumerate(starts):
        end = starts[idx + 1][1] if idx + 1 < len(starts) else end_limit
        spans.append((num, start, end))
    return spans


def section_status(text: str) -> str:
    head = text[:160]
    if re.search(r"(?:\b(?:Omitted|Repealed)\b|\bRep\.\s)", head, re.I):
        return "omitted"
    return "active"


def draft_simple(num: str, title: str, official: str, status: str) -> str:
    return build_simple_summary(
        official,
        title,
        unit_label="Section",
        number=num,
        status=status,
    )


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


def chapter_id(title: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:48]
    return f"chapter-{slug or 'intro'}"


@dataclass
class LawConfig:
    label: str
    pdf: Path
    out: Path
    meta: dict
    preamble_pattern: str
    preamble_simple: str
    arrangement_pages: int = 13
    body_marker: str = "Preamble.—"
    body_page_range: tuple[int, int] = (10, 20)
    body_end_pattern: str | None = None
    # (regex, replacement) applied to the contents titles and the body (source quirks)
    fixes: list[tuple[str, str]] = field(default_factory=list)
    extra: dict = field(default_factory=dict)


EDITION_NOTE = (
    "Plain-language summaries are automatically generated drafts for learning; "
    "always rely on the official text."
)

IPC = LawConfig(
    label="IPC",
    pdf=PDF_PATH,
    out=OUT_PATH,
    meta={
        "lawName": "Indian Penal Code",
        "replacedBy": "Bharatiya Nyaya Sanhita, 2023",
        "replacedOn": "1 July 2024",
        "unitLabel": "Section",
        "partLabel": "Chapter",
    },
    preamble_pattern=r"Preamble\.—(.+?)(?=\n1\.\s+Title and extent)",
    preamble_simple=(
        "The IPC was enacted to create one general criminal code for India, "
        "replacing a patchwork of separate laws so offences and punishments "
        "could be defined clearly and applied consistently."
    ),
)


def build(cfg: LawConfig) -> None:
    doc = fitz.open(cfg.pdf)
    start_page = find_body_start_page(doc, cfg.body_marker, *cfg.body_page_range)
    order, titles, section_chapter = parse_arrangement(doc, min(cfg.arrangement_pages, start_page))

    def fix(text: str) -> str:
        for pat, rep in cfg.fixes:
            text = re.sub(pat, rep, text)
        return text

    titles = {k: fix(v).strip(" .") for k, v in titles.items()}
    # a definitions section lists every defined term in the contents: keep the heading
    titles = {k: re.split(r"\.\s+“", v, 1)[0] for k, v in titles.items()}
    section_chapter = {k: fix(v) for k, v in section_chapter.items()}
    body = "\n\n".join(doc[i].get_text("text") for i in range(start_page, doc.page_count))
    body = re.sub(r"\n{3,}", "\n\n", body)
    body = fix(body)
    if cfg.body_end_pattern:
        end = re.search(cfg.body_end_pattern, body)
        if end:
            body = body[: end.start()]
    # Source typo: a heading like '1[17 “Government”.—' is missing the dot after the number.
    body = re.sub(r"(\n\d*\[)(\d+(?:-I|[A-Z]{0,2})) (?=[“\"])", r"\1\2. ", body)

    preamble_match = re.search(cfg.preamble_pattern, body, re.DOTALL | re.I)
    preamble_text = normalize(preamble_match.group(0)) if preamble_match else ""

    meta = {"source": cfg.pdf.name, "editionNote": EDITION_NOTE, **cfg.meta}
    act = re.search(r"ACT NO\.\s*(\d+\s+OF\s+\d{4})", body, re.I)
    if act:
        meta["actNumber"] = act.group(1)

    parts_meta: list[dict] = []
    part_ids: dict[str, str] = {}
    entries: list[Entry] = []

    if preamble_text:
        parts_meta.append({"id": "preamble", "number": "", "title": "Preamble"})
        entries.append(
            Entry(
                id="preamble",
                number="",
                title="Preamble",
                partId="preamble",
                partTitle="Preamble",
                officialText=preamble_text,
                simpleText=cfg.preamble_simple,
                status="active",
                explainerReviewed=True,
            )
        )

    spans = split_sections(body, order, titles)
    for num, start, end in spans:
        chunk = body[start:end].strip()
        ch_title = section_chapter.get(num, cfg.meta["lawName"])
        pid = part_ids.get(ch_title)
        if not pid:
            pid = chapter_id(ch_title)
            part_ids[ch_title] = pid
            ch_num_match = re.search(r"CHAPTER\s+([IVXLC]+[A-Z]?|\d+)\b", ch_title, re.I)
            parts_meta.append(
                {
                    "id": pid,
                    "number": ch_num_match.group(1).upper() if ch_num_match else "",
                    "title": re.sub(r"^CHAPTER\s+[IVXLC\d]+[A-Z]?\b[\s.—–-]*", "", ch_title, flags=re.I).strip()
                    or ch_title,
                }
            )

        title = titles.get(num, "")
        if not title:
            head = re.match(r"^\d+(?:-I|[A-Z]{0,2})\.\s+([^.—\n]+)", chunk)
            title = head.group(1).strip() if head else f"Section {num}"

        official = normalize(chunk)
        status = section_status(chunk)
        if status == "omitted" or title.strip("[]. ").lower() in {"repealed", "omitted"}:
            status = "omitted"
            old_name = re.match(r"^\d+[A-Z-]*\.\s*\[([^\]]+)\]", official)
            if old_name:
                title = old_name.group(1).strip(" .") + " (repealed)"
        entries.append(
            Entry(
                id=f"section-{num.lower()}",
                number=num,
                title=title,
                partId=pid,
                partTitle=parts_meta[-1]["title"] if parts_meta else ch_title,
                officialText=official,
                simpleText=draft_simple(num, title, official, status),
                status=status,
                explainerReviewed=False,
            )
        )

    payload = {
        "meta": meta,
        "parts": parts_meta,
        "articles": [asdict(e) for e in entries],
    }
    cfg.out.parent.mkdir(parents=True, exist_ok=True)
    cfg.out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{cfg.label}: {len(entries)} entries from {len(spans)} sections ({len(order)} in contents)")


def main() -> None:
    build(IPC)


if __name__ == "__main__":
    main()
