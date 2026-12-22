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
