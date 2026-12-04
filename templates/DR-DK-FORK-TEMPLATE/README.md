# 💎 DR-DK DIAMOND KING OS

> **লক্ষ্য: ১টা Repo Fork করলেই ৯টা SaaS অটো চালু হবে।**  
> *Roadmap goal only — this template does not currently deploy, authenticate to, or control nine external SaaS repositories.*

![JavaScript](https://img.shields.io/badge/JavaScript-enabled-F7DF1E?logo=javascript&logoColor=111)
![Python](https://img.shields.io/badge/Python-enabled-3776AB?logo=python&logoColor=white)
![HTML](https://img.shields.io/badge/HTML5-enabled-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-enabled-1572B6?logo=css3&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-ready-2088FF?logo=githubactions&logoColor=white)

A forkable, mobile-first Diamond King starter: black-and-gold navigation, local catalogue search, nine configurable product cards, and a scheduled editorial-draft workflow.

## What a fork actually does

1. Fork the repository.
2. Enable GitHub Actions in the fork (GitHub may disable Actions on newly forked repositories).
3. Run **DR-DK OS — Daily Editorial Draft** manually, or wait for its daily schedule.
4. The workflow creates a dated Markdown draft with six editorial streams plus one daily free-tool brief. It does **not** invent news, publish to Blogger, deploy SaaS, or access other repositories.
5. Edit `site-config.json` to add destinations you own and have verified.

## Nine product areas

The catalogue includes Sovereign AI OS, Command Center, Learning Journey, Ideas Godown, Private Vault, Video Studio, News Blog, DK Shop and Voyage. Unconnected destinations are visibly marked **Planned / not connected**. Never put private repository URLs, credentials or Vault data in this public file.

## Files

- `index.html`, `style.css`, `main.js`: responsive menu and local search.
- `site-config.json`: editable nine-card catalogue.
- `.github/workflows/auto-setup.yml`: safe fork setup on first push/manual dispatch.
- `.github/workflows/daily-editorial-draft.yml`: scheduled draft generator.
- `scripts/create_daily_draft.py`: creates six-stream daily draft plus one tool brief.
- `editorial/WORKFLOW.md`: editorial rules and approval path.

## Six editorial streams (plus one daily free tool)

1. Curated general news — only from cited, checked sources.
2. Travel news — source/date/fact check required.
3. GitHub news — repository events, commits and PRs verified against GitHub.
4. Travel diary — labelled as a draft until the author supplies/approves the experience.
5. Diamond King AI/build journal — only verified work; AI-authored notes labelled.
6. Diamond Raja owner diary — owner-supplied facts and experiences only; never invented.

**Daily free tool:** one useful tool brief for a relevant page, with test evidence, limitations and a privacy note.

All seven outputs are **drafts**. A human must fact-check, review affiliate disclosures and approve Blogger publication. The workflow does not auto-publish.

## Affiliate links

Use the owner-provided Travelpayouts and Amazon links only where contextually relevant. Preserve tracking parameters exactly, add a clear affiliate disclosure, and check destination/availability before publishing. Do not insert affiliate links into unrelated content.

## Security and permissions

The workflows request only repository contents write permission to create files inside this repository. No cross-repository token, secrets, deployment credential or external write permission is requested. Forking alone never grants access to other repositories.

## Local preview

Open `index.html` in a browser. Search filters the nine-card catalogue locally; it is not global search across SaaS products. Login is a navigation placeholder; no authentication or SSO is implemented.

**Owner / Publisher:** Abu Taher — TRTT Voyage  
**AI collaborator:** Diamond King  
**Governance:** DR-DK SOVEREIGN AI OS 👑💎
