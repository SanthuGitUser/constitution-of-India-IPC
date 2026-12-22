# Indian Law — Plain Guide

Web app for the **Constitution of India**, the **Bharatiya Nyaya Sanhita (BNS)** and the **Indian Penal Code (IPC)**: plain-language summaries, search, and official text side by side with a simple summary.

## Deploy on GitHub Pages

**Easiest:** push the repo, run **`.github/workflows/pages.yml`**, then **Settings → Pages** → **Source: GitHub Actions** (not “Deploy from a branch”).

**Or** build locally (`cd web` → `npm run build`), commit **`docs/`**, set Pages to **`main`** / **`/docs`**.

Site: `https://santhugituser.github.io/constitution-of-India-IPC/`

Full checklist: **[GITHUB-PAGES.md](GITHUB-PAGES.md)**.

The build uses `base: /constitution-of-India-IPC/`. If you rename the repository, edit `repoName` in `web/vite.config.ts`.

## Quick start

```powershell
pip install -r requirements.txt
python scripts/build_data.py      # all extractors in order + validation

cd web
npm install
npm run dev
```

Open the local URL (usually `http://localhost:5173`).

- **Constitution tab**: `?law=constitution` (default)
- **BNS tab**: `?law=bns`
- **IPC tab**: `?law=ipc`
- Deep links: `#constitution-article-21`, `#bns-section-103`, `#ipc-section-302`
- Every BNS and IPC section shows its equivalent in the other law (click to jump).
  Search `ipc 302` on the BNS tab (or `bns 103` on the IPC tab) to find the equivalent.

## Data files

| PDF | Script | JSON |
|-----|--------|------|
| `20240716890312078.pdf` | `scripts/extract_constitution.py` | `web/public/data/constitution.json` |
| `ipc-english.pdf` | `scripts/extract_ipc.py` | `web/public/data/ipc.json` |
| `sources/bns-gazette.pdf` — Gazette of India, Act 45 of 2023 ([egazette.gov.in](https://egazette.gov.in/WriteReadData/2023/250883.pdf)) | `scripts/extract_bns.py` | `web/public/data/bns.json` |
| `sources/bns-ipc-comparative.pdf` — BNS/IPC corresponding section table, UP Police ([uppolice.gov.in](https://uppolice.gov.in/site/writereaddata/siteContent/Three%20New%20Major%20Acts/202406281710564823BNS_IPC_Comparative.pdf)) | `scripts/parse_bns_ipc_table.py` | `scripts/data/bns_ipc_map.json` |

Re-run the matching script after replacing a PDF.

## Tests and data checks

```powershell
python -m pytest -q scripts        # unit tests for splitting + summaries
python scripts/validate_data.py    # completeness checks on the generated JSON
```

Both run in the Pages workflow before the build, so incomplete data cannot be deployed.
Current coverage: **Constitution 501 entries (all 25 parts in force)**, **BNS 358 of 358 sections (20 chapters)**,
**IPC 575 sections (all 23 chapters)**. Correspondence: all 358 BNS sections linked (348 to IPC sections,
10 new in BNS); 18 IPC sections marked as dropped (e.g. 124A sedition, 377, 497 adultery, 309).

## Note on the IPC

The IPC was replaced by the **Bharatiya Nyaya Sanhita, 2023 (BNS)** from **1 July 2024**. The app has a BNS tab, shows a banner on the IPC
tab, and links each IPC section to its BNS equivalent. The IPC still applies to offences committed before that date.

## Disclaimer

Plain-language summaries are for learning only. Use the official Gazette or government publication for legal proceedings.
