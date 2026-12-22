# Indian Law — Plain Guide

Web app for the **Constitution of India** and **Indian Penal Code (IPC)**: plain-language summaries, search, and official text side by side with a simple summary.

## Deploy on GitHub Pages

**Easiest:** push the repo, run **`.github/workflows/pages.yml`**, then **Settings → Pages** → **Source: GitHub Actions** (not “Deploy from a branch”).

**Or** build locally (`cd web` → `npm run build`), commit **`docs/`**, set Pages to **`main`** / **`/docs`**.

Site: `https://santhugituser.github.io/constitution-of-India-IPC/`

Full checklist: **[GITHUB-PAGES.md](GITHUB-PAGES.md)**.

The build uses `base: /constitution-of-India-IPC/`. If you rename the repository, edit `repoName` in `web/vite.config.ts`.

## Quick start

```powershell
pip install -r requirements.txt
python scripts/extract_constitution.py
python scripts/extract_ipc.py

cd web
npm install
npm run dev
```

Open the local URL (usually `http://localhost:5173`).

- **Constitution tab**: `?law=constitution` (default)
- **IPC tab**: `?law=ipc`
- Deep links: `#constitution-article-21`, `#ipc-section-302`

## Data files

| PDF | Script | JSON |
|-----|--------|------|
| `20240716890312078.pdf` | `scripts/extract_constitution.py` | `web/public/data/constitution.json` |
| `ipc-english.pdf` | `scripts/extract_ipc.py` | `web/public/data/ipc.json` |

Re-run the matching script after replacing a PDF.

## Tests and data checks

```powershell
python -m pytest -q scripts        # unit tests for splitting + summaries
python scripts/validate_data.py    # completeness checks on the generated JSON
```

Both run in the Pages workflow before the build, so incomplete data cannot be deployed.
Current coverage: **Constitution 501 entries (all 25 parts in force)**, **IPC 570 sections (all 23 chapters)**.

## Note on the IPC

The IPC was replaced by the **Bharatiya Nyaya Sanhita, 2023 (BNS)** from **1 July 2024**. The app shows a banner saying so;
the IPC still applies to offences committed before that date.

## Disclaimer

Plain-language summaries are for learning only. Use the official Gazette or government publication for legal proceedings.
