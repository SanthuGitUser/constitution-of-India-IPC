# Indian Law — Plain Guide

Web app for the **Constitution of India**, the new criminal laws — **Bharatiya Nyaya Sanhita (BNS)**, **Bharatiya Nagarik Suraksha Sanhita (BNSS)** and **Bharatiya Sakshya Adhiniyam (BSA)** — and the laws they replaced, the **Indian Penal Code (IPC)**, **Code of Criminal Procedure (CrPC)** and **Indian Evidence Act (IEA)**: plain-language summaries, search, and official text side by side with a simple summary.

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
- **Home page** (no `?law=`): law cards with counts and a search across all seven laws
  (`?q=bail`). Results are grouped by law with matches highlighted; `BNS 103` or `Article 21`
  jumps straight there, and a bare number shows that number in every law. Each law’s own search
  box links to “Search all laws”. The index is `web/public/data/search-index.json`, written by
  `scripts/write_manifest.py`.
- **Copy citation / Copy link** on every provision, e.g.
  `Section 302, Indian Penal Code, 1860 (Act No. 45 of 1860) [now BNS s. 103]`.
- **Reading**: official text broken into sub-sections, clauses, provisos, explanations and illustrations;
  amendment footnotes collected at the end. **Compare side by side** shows old and new sections together.
- **Navigation**: chapter filter in the sidebar, Previous / Next, keys <kbd>←</kbd> <kbd>→</kbd> and <kbd>/</kbd> (search).
- **Cross-references**: “section 437” or “article 32” in the official text opens that provision;
  references to other Acts (“section 2 of the Juvenile Justice … Act”) are left as plain text.
- **Compare with highlighted changes**: in side-by-side view, words dropped from the old law and
  words added in the new one are marked (word-level diff; can be switched off).
- **Previews**: hovering or focusing a cross-reference or a “Now in” chip shows its title and summary.
- **Continue reading** on the home page (last 8 provisions opened), <kbd>?</kbd> for a shortcuts
  panel, and a back-to-top button.
- **Reading controls**: show both panes, the summary only or the official text only, and three text
  sizes (saved in the browser).
- **Bookmarks** (☆ on each provision, listed on the home page) and **recent searches**, both saved
  in the browser.
- **Phones**: the chapter list opens as a slide-out drawer (☰ button; Esc or tap outside closes it).
- **Offline / install**: a service worker (`web/public/sw.js`) caches the app and every law you
  have opened, and the web manifest lets it be installed as an app.
- **Dark mode**: follows the system setting; the ☾/☀ button overrides it (saved in the browser).
- Tabs: `?law=bns`, `?law=bnss`, `?law=bsa`, `?law=ipc`, `?law=crpc`, `?law=iea`
- Deep links: `#constitution-article-21`, `#bns-section-103`, `#bnss-section-173`, `#ipc-section-302`, `#crpc-section-154`, `#bsa-section-63`, `#iea-section-65b`
- Every BNS/IPC, BNSS/CrPC and BSA/Evidence Act section shows its equivalent in the other law (click to jump).
  Search `ipc 302` on the BNS tab, `crpc 154` on the BNSS tab, `iea 65B` on the BSA tab (and the reverse) to find the equivalent.

## Data files

| PDF | Script | JSON |
|-----|--------|------|
| `20240716890312078.pdf` | `scripts/extract_constitution.py` | `web/public/data/constitution.json` |
| `ipc-english.pdf` | `scripts/extract_ipc.py` | `web/public/data/ipc.json` |
| `sources/bns-gazette.pdf` — Gazette of India, Act 45 of 2023 ([egazette.gov.in](https://egazette.gov.in/WriteReadData/2023/250883.pdf)) | `scripts/extract_sanhita.py` | `web/public/data/bns.json` |
| `sources/crpc-english.pdf` — CrPC 1973, India Code text ([s3waas.gov.in](https://cdnbbsr.s3waas.gov.in/s3ec044a11654ad1e1e48352252859ff30/uploads/2023/11/2023110156.pdf)) | `scripts/extract_crpc.py` | `web/public/data/crpc.json` |
| `sources/bnss-gazette.pdf` — Gazette of India, Act 46 of 2023 ([egazette.gov.in](https://egazette.gov.in/WriteReadData/2023/250884.pdf)) | `scripts/extract_sanhita.py` | `web/public/data/bnss.json` |
| `sources/bnss-crpc-comparative.pdf` — BNSS/CrPC corresponding section table, UP Police ([uppolice.gov.in](https://uppolice.gov.in/site/writereaddata/siteContent/Three%20New%20Major%20Acts/202407031502194192BNSS2023-20-45.pdf)) | `scripts/parse_correspondence.py` | `scripts/data/bnss_crpc_map.json` |
| `sources/iea-english.pdf` — Indian Evidence Act 1872, India Code text, hosted by NCW ([ncw.gov.in](https://cdn.ncw.gov.in/wp-content/uploads/2022/12/THEINDIANEVIDENCEACT1872_0.pdf)) | `scripts/extract_iea.py` | `web/public/data/iea.json` |
| `sources/bsa-gazette.pdf` — Gazette of India, Act 47 of 2023 ([egazette.gov.in](https://egazette.gov.in/WriteReadData/2023/250882.pdf)) | `scripts/extract_sanhita.py` | `web/public/data/bsa.json` |
| `sources/bsa-iea-comparative.pdf` — BSA/IEA corresponding section table, UP Police ([uppolice.gov.in](https://uppolice.gov.in/site/writereaddata/siteContent/Three%20New%20Major%20Acts/202407031507276576BSA2023-9-25.pdf)) | `scripts/parse_correspondence.py` | `scripts/data/bsa_iea_map.json` |
| `sources/bns-ipc-comparative.pdf` — BNS/IPC corresponding section table, UP Police ([uppolice.gov.in](https://uppolice.gov.in/site/writereaddata/siteContent/Three%20New%20Major%20Acts/202406281710564823BNS_IPC_Comparative.pdf)) | `scripts/parse_correspondence.py` | `scripts/data/bns_ipc_map.json` |

Re-run the matching script after replacing a PDF.

## Tests and data checks

```powershell
python -m pytest -q scripts        # unit tests for splitting + summaries
python scripts/validate_data.py    # completeness checks on the generated JSON
```

Both run in the Pages workflow before the build, so incomplete data cannot be deployed.
Current coverage: **Constitution 501 entries (all 25 parts in force)**, **BNS 358 of 358 sections (20 chapters)**,
**IPC 575 sections (all 23 chapters)**, **BNSS 531 of 531 sections (39 chapters)**, **CrPC 534 sections (all 37 chapters + VIIA, XXIA)**,
**BSA 170 of 170 sections (12 chapters)**, **Indian Evidence Act 185 sections (11 chapters)**.
Correspondence: all 358 BNS sections linked (348 to IPC, 10 new; 18 IPC sections dropped, e.g. 124A sedition,
377, 497 adultery); all 531 BNSS sections linked (522 to CrPC, 9 new such as 530 electronic trials; 11 CrPC sections dropped); all 170 BSA sections linked (168 to the Evidence Act,
2 new; 5 Evidence Act sections dropped, e.g. 166 jury questions).

## Note on the IPC, CrPC and Evidence Act

The IPC, CrPC and Indian Evidence Act were replaced by the **Bharatiya Nyaya Sanhita, 2023 (BNS)**, the **Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)** and the **Bharatiya Sakshya Adhiniyam, 2023 (BSA)** from **1 July 2024**. The old-law tabs show a banner saying so and link each
section to its new equivalent. The old codes still apply to offences committed before that date.

## Disclaimer

Plain-language summaries are for learning only. Use the official Gazette or government publication for legal proceedings.
