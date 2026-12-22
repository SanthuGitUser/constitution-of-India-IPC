"""Write web/public/data/manifest.json (per-law counts for the home page) and
web/public/data/search-index.json (compact index for search across all laws)."""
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

    # [law, id, number, title, summary excerpt, status flag] — one row per provision
    rows = []
    for key in LAWS:
        d = json.loads((DATA / f"{key}.json").read_text(encoding="utf-8"))
        for a in d["articles"]:
            summary = a["simpleText"]
            if summary.lower().startswith(a["title"].lower().rstrip(".") + ":"):
                summary = summary[len(a["title"].rstrip(".")) + 1 :].strip()
            if len(summary) > 200:
                summary = summary[:197].rsplit(" ", 1)[0] + "…"
            rows.append([key, a["id"], a["number"], a["title"], summary, 0 if a["status"] == "active" else 1])
    (DATA / "search-index.json").write_text(
        json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    print("search index:", len(rows), "rows")
    print("manifest:", {k: v["units"] for k, v in out.items()})


if __name__ == "__main__":
    main()
