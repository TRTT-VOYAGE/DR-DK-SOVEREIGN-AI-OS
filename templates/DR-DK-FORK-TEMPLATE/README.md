# 💎 DR-DK DIAMOND KING OS

> **লক্ষ্য: ১টা Repo Fork করলেই ৯টা SaaS অটো চালু হবে।**  
> *Roadmap goal only — this template does not currently deploy, authenticate to, or control nine external SaaS repositories.*

![JavaScript](https://img.shields.io/badge/JavaScript-enabled-F7DF1E?logo=javascript&logoColor=111)
![Python](https://img.shields.io/badge/Python-enabled-3776AB?logo=python&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-enabled-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-enabled-1572B6?logo=css3&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-ready-2088FF?logo=githubactions&logoColor=white)

A forkable, mobile-first Diamond King starter: black-and-gold navigation, local catalogue search, nine configurable product cards, and a scheduled editorial-draft workflow.

## Template status — important

This is currently a **template source folder inside DR-DK SOVEREIGN AI OS**, not a separately created GitHub repository. GitHub repository creation is not available through the connected integration in this workflow.

To make it a working standalone starter:
1. Create a new repository named `DR-DK-FORK-TEMPLATE` in GitHub.
2. Copy the contents of this folder to the **root** of that new repository (including its root-level `.github/workflows/` directory).
3. Enable GitHub Actions in the new repository.
4. Keep the workflow token permissions at the minimum required level. The daily workflow uses `contents: read` for evidence collection/build and grants `contents: write` plus `pull-requests: write` only to the separate draft-PR job. Do not grant unrelated permissions.
5. Run **DR-DK OS — Daily Editorial Draft** manually, or wait for its daily schedule.

The workflows are nested in this source folder here. They will **not** run while they remain nested inside the OS-AI repository; GitHub only discovers workflows from the repository-root `.github/workflows/` directory.

## What the starter actually does

- The setup workflow validates local files and writes a setup report inside its own repository.
- The daily workflow collects current-repository commit metadata plus metadata from owner-authorized RSS/Atom feeds, validates evidence metadata, runs regression tests and creates a dated Markdown draft with six editorial streams plus one daily free-tool brief.
- It fetches RSS/Atom metadata only from feeds explicitly configured with owner-confirmed permission. The default feed registry is empty. It does **not** independently verify news claims, publish to Blogger, deploy SaaS, or access other repositories.
- Edit the `products` array in `main.js` to change visible cards, and keep the machine-readable `site-config.json` manifest in sync. Add only destinations you own and have verified.

## Evidence intake

Add optional source records to `editorial/evidence/daily.json`. Each item must include a title, absolute HTTPS source URL, source type, publication date, checked date, claim list and a submitter verification label. A two-source-correlated label requires at least one corroborating HTTPS URL.

The generator validates metadata only; it does not open story URLs or prove claims. The RSS collector reads only owner-authorized feeds listed in `editorial/sources/feeds.json`; public accessibility is not a licence. A valid record is **not** a fact-check. Every item remains **WAITING FOR OWNER**. If the manifest is empty, the draft says **NO VERIFIED EVIDENCE PROVIDED** rather than inventing a news story. Invalid records fail generation.

## Nine product areas

The catalogue includes Sovereign AI OS, Command Center, Learning Journey, Ideas Godown, Private Vault, Video Studio, News Blog, DK Shop and Voyage. Unconnected destinations are visibly marked **Planned / not connected**. Never put private repository URLs, credentials or Vault data in this public file.

## Files

- `index.html`, `style.css`, `main.js`: responsive menu and local search.
- `site-config.json`: machine-readable nine-card catalogue manifest (keep it in sync with `main.js`).
- `.github/workflows/auto-setup.yml`: safe fork setup after copied to the repository root.
- `.github/workflows/daily-editorial-draft.yml`: scheduled evidence-aware draft generator and regression tests.
- `scripts/create_daily_draft.py`: validates evidence metadata and creates six-stream draft plus one tool brief.
- `scripts/collect_news_feeds.py`: collects RSS/Atom metadata from owner-authorized feeds only.
- `editorial/sources/feeds.json`: owner-managed feed registry; empty by default.
- `tests/test_collect_news_feeds.py`: offline RSS/Atom collector regression tests.
- `scripts/collect_news_feeds.py`: collects RSS/Atom metadata from owner-authorized feeds only.
- `editorial/sources/feeds.json`: owner-managed feed registry; empty by default.
- `tests/test_collect_news_feeds.py`: offline RSS/Atom collector regression tests.
- `editorial/evidence/daily.json`: optional source-evidence intake manifest.
- `editorial/WORKFLOW.md`: evidence contract, editorial rules and approval path.

## Six editorial streams (plus one daily free tool)

1. Curated general news — only from cited, checked sources.
2. Travel news — source/date/fact check required.
3. GitHub news — repository events, commits and PRs verified against GitHub.
4. Travel diary — labelled as a draft until the author supplies/approves the experience.
5. Diamond King AI/build journal — only verified work; AI-authored notes labelled.
6. Diamond Raja owner diary — owner-supplied facts and experiences only; never invented.

**Daily free tool:** one useful tool brief for a relevant page, with test evidence, limitations and a privacy note.

All seven outputs are **drafts**. A human must open sources, fact-check claims, review affiliate disclosures and approve Blogger publication. The workflow does not auto-publish.

## Affiliate links

Use the owner-provided Travelpayouts and Amazon links only where contextually relevant. Preserve tracking parameters exactly, add a clear affiliate disclosure, and check destination/availability before publishing. Do not insert affiliate links into unrelated content.

## Security and permissions

The daily workflow separates read-only evidence collection from the narrowly scoped draft-PR job (`contents: write` and `pull-requests: write`). It proposes changes on a date-scoped feature branch; it does not push to the default branch, merge the PR, publish to Blogger or deploy. No PAT, cross-repository token, deployment credential or external write permission is requested. Forking alone never grants access to other repositories.

## Local preview

Open `index.html` in a browser. Search filters the nine-card catalogue locally; it is not global search across SaaS products. Login is a navigation placeholder; no authentication or SSO is implemented.

**Owner / Publisher:** Abu Taher — TRTT Voyage  
**AI collaborator:** Diamond King  
**Governance:** DR-DK SOVEREIGN AI OS 👑💎
