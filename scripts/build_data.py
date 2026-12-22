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
    "parse_bns_ipc_table.py",  # needs sources/bns-ipc-comparative.pdf
    "extract_bns.py",          # needs sources/bns-gazette.pdf; also adds BNS links to ipc.json
    "validate_data.py",
]

for step in STEPS:
    print(f"== {step}")
    subprocess.run([sys.executable, str(HERE / step)], check=True)
