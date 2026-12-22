"""Extract the Code of Criminal Procedure, 1973 (India Code layout) into JSON.

Source: sources/crpc-english.pdf (India Code text, amended to 2019), see README.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from extract_ipc import ROOT, LawConfig, build  # noqa: E402

CRPC = LawConfig(
    label="CrPC",
    pdf=ROOT / "sources" / "crpc-english.pdf",
    out=ROOT / "web" / "public" / "data" / "crpc.json",
    meta={
        "lawName": "Code of Criminal Procedure",
        "replacedBy": "Bharatiya Nagarik Suraksha Sanhita, 2023",
        "replacedOn": "1 July 2024",
        "unitLabel": "Section",
        "partLabel": "Chapter",
    },
    preamble_pattern=r"An Act to consolidate and amend the law relating to Criminal Procedure.+?(?=\n1\.\s+Short title)",
    preamble_simple=(
        "The CrPC set out how criminal cases ran in India: how police register and "
        "investigate offences, how people are arrested and granted bail, and how trials, "
        "appeals and sentences are carried out."
    ),
    arrangement_pages=21,
    body_marker="An Act to consolidate",
    body_page_range=(15, 26),
    # the Schedules (classification of offences, forms) follow the last section
    body_end_pattern=r"\n[\s\d]*THE FIRST SCHEDULE\s*\nCLASSIFICATION OF OFFENCES",
)

if __name__ == "__main__":
    build(CRPC)
