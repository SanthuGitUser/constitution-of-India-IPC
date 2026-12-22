"""Write web/public/data/manifest.json: per-law counts for the home page."""
from __future__ import annotations

import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "web" / "public" / "data"
LAWS = ["constitution", "bns", "bnss", "bsa", "ipc", "crpc", "iea"]


def main() -> None:
    out: dict[str, dict] = {}
    for key in LAWS:
        d = json.loads((DATA / f"{key}.json").read_text(encoding="utf-8"))
        units = [a for a in d["articles"] if a["number"]]
        out[key] = {
            "units": len(units),
            "inForce": sum(1 for a in units if a["status"] == "active"),
            "parts": sum(1 for p in d["parts"] if p["id"] != "preamble"),
            "linked": sum(1 for a in units if a.get("correspondsTo")),
            "new": sum(1 for a in units if a.get("isNew")),
            "dropped": sum(1 for a in units if a.get("droppedInSuccessor")),
            "asOn": d["meta"].get("asOn"),
        }
    (DATA / "manifest.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
    print("manifest:", {k: v["units"] for k, v in out.items()})


if __name__ == "__main__":
    main()
