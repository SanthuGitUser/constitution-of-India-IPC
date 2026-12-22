"""Extract the Indian Evidence Act, 1872 (India Code layout) into JSON.

Source: sources/iea-english.pdf (India Code text, amended to 2013), see README.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from extract_ipc import ROOT, LawConfig, build  # noqa: E402

IEA = LawConfig(
    label="IEA",
    pdf=ROOT / "sources" / "iea-english.pdf",
    out=ROOT / "web" / "public" / "data" / "iea.json",
    meta={
        "lawName": "Indian Evidence Act",
        "replacedBy": "Bharatiya Sakshya Adhiniyam, 2023",
        "replacedOn": "1 July 2024",
        "unitLabel": "Section",
        "partLabel": "Chapter",
    },
    preamble_pattern=r"Preamble\.—.+?(?=\nPART I\b)",
    preamble_simple=(
        "The Evidence Act set the rules for proving facts in Indian courts: which facts "
        "are relevant, how they may be proved (by witnesses, documents or electronic "
        "records), who must prove what, and how witnesses are examined."
    ),
    arrangement_pages=9,
    body_marker="Preamble.",
    body_page_range=(5, 12),
    body_end_pattern=r"\nTHE SCHEDULE\.",
    fixes=[
        (r"―\s?", "“"),  # mis-encoded quotation marks in this PDF
        (r"‖", "”"),
        (r"\s*––\s*", "—"),  # double en dash used as the heading dash
        (r"\n1(145|161)\. ", r"\n\1. "),  # footnote marker fused to the section number
    ],
)

if __name__ == "__main__":
    build(IEA)
