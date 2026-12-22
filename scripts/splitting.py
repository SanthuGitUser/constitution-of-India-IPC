"""Robust splitting of a legal text body into numbered provisions.

A greedy forward scan breaks when one heading is matched too far ahead (e.g. a
cross-reference or footnote), silently skipping every provision in between. Here we
collect *all* plausible anchors for every number listed in the table of contents and
choose the longest chain that is increasing both in contents order and in text
position (longest increasing subsequence).
"""
from __future__ import annotations

import bisect
import re
from typing import Callable


def candidate_anchors(body: str, num: str, is_anchor: Callable[[str, int, str], bool]) -> list[int]:
    # optional footnote marker such as "2[" before the number (inserted provisions)
    pattern = re.compile(rf"(?:^|\n)[^\w\n\[]{{0,4}}(\d*\**\[)?({re.escape(num)})\.\s*(?=[\w\[\"\u201c'])")
    out: list[int] = []
    for m in pattern.finditer(body):
        anchor = m.start() + (1 if body[m.start()] == "\n" else 0)
        inner = m.start(2)
        if is_anchor(body, inner, num):
            out.append(anchor)
    return out


def title_matches(body: str, inner: int, num: str, title: str) -> bool:
    """True when the text right after the number starts like the contents title."""
    if not title:
        return False
    words = re.findall(r"[a-z]+", title.lower())[:3]
    if not words:
        return False
    head = re.findall(r"[a-z]+", body[inner + len(num) + 1 : inner + len(num) + 160].lower())[: len(words)]
    return head == words


def ordered_starts(
    body: str, order: list[str], is_anchor: Callable[[str, int, str], bool]
) -> list[tuple[str, int]]:
    """Return (number, start) pairs: the longest chain increasing in order and position."""
    seq: list[tuple[int, int]] = []  # (order_idx, pos)
    for i, num in enumerate(order):
        for pos in sorted(candidate_anchors(body, num, is_anchor), reverse=True):
            seq.append((i, pos))

    # LIS on pos (strict), seq is grouped by order_idx with descending pos so at most
    # one anchor per number is chosen.
    tails: list[int] = []
    tails_idx: list[int] = []
    prev: list[int] = [-1] * len(seq)
    for k, (_, pos) in enumerate(seq):
        j = bisect.bisect_left(tails, pos)
        if j == len(tails):
            tails.append(pos)
            tails_idx.append(k)
        else:
            tails[j] = pos
            tails_idx[j] = k
        prev[k] = tails_idx[j - 1] if j > 0 else -1

    chain: list[tuple[str, int]] = []
    k = tails_idx[-1] if tails_idx else -1
    while k != -1:
        i, pos = seq[k]
        chain.append((order[i], pos))
        k = prev[k]
    chain.reverse()
    return chain
