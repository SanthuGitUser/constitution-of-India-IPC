"""Unit tests for the extraction helpers. Run: python -m pytest scripts"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from plain_language import build_simple_summary, simplify_phrasing  # noqa: E402
from splitting import ordered_starts, title_matches  # noqa: E402


def _anchor(body: str, i: int, num: str) -> bool:
    return ".—" in body[i : i + 80]


def test_lis_skips_far_false_match() -> None:
    # "2." appears first as a cross-reference far ahead; greedy scanning would jump there.
    body = "\n1. One.—a\n2. Two.—b\n3. Three.—c\n4. Four.—d\n2. Two.—again"
    starts = ordered_starts(body, ["1", "2", "3", "4"], _anchor)
    assert [n for n, _ in starts] == ["1", "2", "3", "4"]
    assert [p for _, p in starts] == sorted(p for _, p in starts)


def test_footnote_prefixed_heading() -> None:
    body = "\n1. One.—a\n**1[370. Temporary.—b\n371. Next.—c"
    starts = ordered_starts(body, ["1", "370", "371"], _anchor)
    assert [n for n, _ in starts] == ["1", "370", "371"]


def test_title_match() -> None:
    body = "\n136. Special\nleave\nto appeal Notwithstanding"
    assert title_matches(body, 1, "136", "Special leave to appeal by the Supreme Court")
    assert not title_matches(body, 1, "136", "Something else")


def test_murder_summary_grammar() -> None:
    s = build_simple_summary(
        "302. Punishment for murder.—Whoever commits murder shall be punished with death, "
        "or imprisonment for life, and shall also be liable to fine.",
        "Punishment for murder",
        unit_label="Section",
        number="302",
        status="active",
    )
    assert "they can be sentenced to death" in s
    assert "may also have to pay a fine" in s
    assert " ," not in s


def test_omitted() -> None:
    s = build_simple_summary("31D. Omitted.", "x", unit_label="Article", number="31D", status="omitted")
    assert "no longer in force" in s


def test_shall_rewrites() -> None:
    assert simplify_phrasing("There shall be a President") == "There will be a President"


def test_bns_summary_uses_main_clause_not_explanation() -> None:
    s = build_simple_summary(
        "303. (1) Whoever, intending to take dishonestly any movable property out of the "
        "possession of any person without that person's consent, moves that property, is said "
        "to commit theft. Explanation 1.—A thing so long as it is attached to the earth is not "
        "the subject of theft.",
        "Theft",
        unit_label="Section",
        number="303",
        status="active",
        inline_heading=False,
    )
    assert "intending to take dishonestly" in s
    assert "attached to the earth" not in s


def test_bns_repeal_section_not_flagged_omitted() -> None:
    s = build_simple_summary(
        "358. (1) The Indian Penal Code is hereby repealed.",
        "Repeal and savings",
        unit_label="Section",
        number="358",
        status="active",
        inline_heading=False,
    )
    assert "no longer in force" not in s


def test_correspondence_row_patterns() -> None:
    from parse_correspondence import BNS_START, OLD_START as IPC_START

    assert BNS_START.match("103. Murder").group(1) == "103"
    assert BNS_START.match("29.").group(1) == "29"
    assert BNS_START.match("120(1)").group(1) == "120"
    assert IPC_START.match("228A (3)").group(1) == "228A"
    assert IPC_START.match("171-I. Failure to keep election accounts").group(1) == "171-I"
    assert IPC_START.match("376DA.Punishment").group(1) == "376DA"


def test_crpc_table_patterns() -> None:
    from parse_correspondence import MERGED_OLD, OLD_START

    assert OLD_START.match("151 Arrest to prevent commission").group(1) == "151"
    assert OLD_START.match("41A.   Notice of appearance").group(1) == "41A"
    assert MERGED_OLD.search(" Language of record of evidence.  277. Language").group(1) == "277"


def test_merged_old_number_after_full_stop() -> None:
    from parse_correspondence import MERGED_OLD

    m = MERGED_OLD.search(" Admissibility of electronic records. 65B. Admissibility of electronic")
    assert m and m.group(1) == "65B"


def test_shall_apply() -> None:
    assert simplify_phrasing("Nothing in this Adhiniyam shall apply") == "Nothing in this Adhiniyam applies"
