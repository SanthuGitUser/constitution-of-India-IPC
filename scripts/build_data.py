"""Rebuild all law JSON in the required order, then validate.

    python scripts/build_data.py
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
STEPS = [
    "extract_constitution.py",
    "extract_ipc.py",
    "extract_crpc.py",         # needs sources/crpc-english.pdf
    "extract_iea.py",          # needs sources/iea-english.pdf
    "parse_correspondence.py",  # needs sources/*-comparative.pdf
    "extract_sanhita.py",      # BNS, BNSS, BSA from sources/*-gazette.pdf; adds links to old laws
    "write_manifest.py",       # counts for the home page
    "validate_data.py",
]

for step in STEPS:
    print(f"== {step}")
    subprocess.run([sys.executable, str(HERE / step)], check=True)
