# T-1 ALL-LIVE follow-up — dark mode and CI evidence

**Date:** 2026-12-04  
**Owner-declared Total Tiger count:** 250

## Blogger automatic dark mode

- PR #175: https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE/pull/175
- Adds CSS-only `prefers-color-scheme: dark` overrides using DR-DK black/gold colours to the version-controlled Blogger theme XML.
- Preserves existing Blogger widget IDs and data tags.
- Adds an XML parse and dark-mode regression test plus a read-only validation workflow.
- PASS: Blogger Dark Mode Validation run #1.
- PASS: PR Asset & Syntax Validation, TRTT Repository CI, GitHub Pages safe build, TRTT 24/7 Development Pipeline.
- FAIL: legacy `trtt-news-draft.yml` and `article-validation-tests.yml` workflow runs failed without job records.
- SKIPPED: V106 Protected workflow is owner-merge-only.
- PR remains open because ALL-LIVE main is protected. No Blogger theme import/publication occurred.

## ALL-LIVE README badges and menu PRs

- PR #174: requested HTML5, CSS3, JavaScript, Python and TypeScript badges; all five source types exist in the repository file inventory. PR remains open because main is protected.
- PR #173: T-11 navigation/README PR remains open. Review found its diff disables the existing article validation workflow. A safety comment was added; do not merge until the validation coverage is restored or replaced with an approved safe workflow.

## Product and automation status

- The OS-AI hub PR #280 is merged; it is a static bilingual catalogue and not yet a deployed cross-SaaS menu adapter.
- The six daily editorial streams are reserved in the hub, but scheduled content generation and public publishing are not implemented.
- Travelpayouts/Amazon catalogue links remain stored in OS-AI; no partner-link reachability, commission or publication success is claimed here.
- No production Blogger publication, Vercel deployment, Cloudflare DNS, credentials or private Vault contents changed.
