# Indian Law — Plain Guide

Web app for the **Constitution of India**, the new criminal laws — **Bharatiya Nyaya Sanhita (BNS)** and **Bharatiya Nagarik Suraksha Sanhita (BNSS)** — and the laws they replaced, the **Indian Penal Code (IPC)** and **Code of Criminal Procedure (CrPC)**: plain-language summaries, search, and official text side by side with a simple summary.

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
- Tabs: `?law=bns`, `?law=bnss`, `?law=ipc`, `?law=crpc`
- Deep links: `#constitution-article-21`, `#bns-section-103`, `#bnss-section-173`, `#ipc-section-302`, `#crpc-section-154`
- Every BNS/IPC and BNSS/CrPC section shows its equivalent in the other law (click to jump).
  Search `ipc 302` on the BNS tab, `crpc 154` on the BNSS tab (and the reverse) to find the equivalent.

## Data files

| PDF | Script | JSON |
|-----|--------|------|
| `20240716890312078.pdf` | `scripts/extract_constitution.py` | `web/public/data/constitution.json` |
| `ipc-english.pdf` | `scripts/extract_ipc.py` | `web/public/data/ipc.json` |
| `sources/bns-gazette.pdf` — Gazette of India, Act 45 of 2023 ([egazette.gov.in](https://egazette.gov.in/WriteReadData/2023/250883.pdf)) | `scripts/extract_sanhita.py` | `web/public/data/bns.json` |
| `sources/crpc-english.pdf` — CrPC 1973, India Code text ([s3waas.gov.in](https://cdnbbsr.s3waas.gov.in/s3ec044a11654ad1e1e48352252859ff30/uploads/2023/11/2023110156.pdf)) | `scripts/extract_crpc.py` | `web/public/data/crpc.json` |
| `sources/bnss-gazette.pdf` — Gazette of India, Act 46 of 2023 ([egazette.gov.in](https://egazette.gov.in/WriteReadData/2023/250884.pdf)) | `scripts/extract_sanhita.py` | `web/public/data/bnss.json` |
| `sources/bnss-crpc-comparative.pdf` — BNSS/CrPC corresponding section table, UP Police ([uppolice.gov.in](https://uppolice.gov.in/site/writereaddata/siteContent/Three%20New%20Major%20Acts/202407031502194192BNSS2023-20-45.pdf)) | `scripts/parse_correspondence.py` | `scripts/data/bnss_crpc_map.json` |
| `sources/bns-ipc-comparative.pdf` — BNS/IPC corresponding section table, UP Police ([uppolice.gov.in](https://uppolice.gov.in/site/writereaddata/siteContent/Three%20New%20Major%20Acts/202406281710564823BNS_IPC_Comparative.pdf)) | `scripts/parse_correspondence.py` | `scripts/data/bns_ipc_map.json` |

Re-run the matching script after replacing a PDF.

## Tests and data checks

```powershell
python -m pytest -q scripts        # unit tests for splitting + summaries
python scripts/validate_data.py    # completeness checks on the generated JSON
```

Both run in the Pages workflow before the build, so incomplete data cannot be deployed.
Current coverage: **Constitution 501 entries (all 25 parts in force)**, **BNS 358 of 358 sections (20 chapters)**,
**IPC 575 sections (all 23 chapters)**, **BNSS 531 of 531 sections (39 chapters)**, **CrPC 534 sections (all 37 chapters + VIIA, XXIA)**.
Correspondence: all 358 BNS sections linked (348 to IPC, 10 new; 18 IPC sections dropped, e.g. 124A sedition,
377, 497 adultery); all 531 BNSS sections linked (522 to CrPC, 9 new such as 530 electronic trials; 10 CrPC sections dropped).

## Note on the IPC and CrPC

The IPC and CrPC were replaced by the **Bharatiya Nyaya Sanhita, 2023 (BNS)** and the **Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)** from **1 July 2024**. The old-law tabs show a banner saying so and link each
section to its new equivalent. The old codes still apply to offences committed before that date.

## Disclaimer

Plain-language summaries are for learning only. Use the official Gazette or government publication for legal proceedings.
