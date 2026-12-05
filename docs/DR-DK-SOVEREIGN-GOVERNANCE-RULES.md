# DR-DK SOVEREIGN GOVERNANCE — RULE 01 & RULE 02

Status: Owner-approved implementation contract (2026-12-05)
Authority: TRTT-VOYAGE repository owner
Canonical policy source: DR-DK SOVEREIGN AI OS

## RULE 01 — NINE-REPO SOVEREIGN GOVERNANCE

1. The nine designated repositories remain independently owned sources of truth under the verified TRTT-VOYAGE GitHub owner.
2. Shared identity, repository registry, policy, orchestration contracts and append-only evidence memory are maintained by the DR-DK SOVEREIGN AI OS.
3. All changes use a scoped feature branch and pull request. Never push directly to main.
4. Before merge, inspect the target repository, open PRs, branch/base state, changed files, required checks and security impact.
5. Merge only the approved scope after required checks pass and the diff is read back. Stop on conflicts, failed/required-but-missing checks, unexpected files or security-sensitive changes.
6. No repository deletion, archive, overwrite, visibility/permission change, secrets change, production configuration change, publish or deploy without separate explicit approval.
7. Record exact repository, branch, commit, PR, test and integration evidence in append-only OS memory. Label outcomes PASS, FAIL, NOT TESTED or BLOCKED.
8. A planned connector, mock test, README statement or local-only handoff is not proof of live integration.
9. Keep private repository content and credentials out of public repositories, logs, websites and pull-request bodies.

## RULE 02 — UNIVERSAL ONE-MENU SYSTEM

1. The canonical navigation catalogue and reusable menu source live in this OS repository under `navigation/`.
2. Participating TRTT web properties consume the same category model, labels, verified destinations, search behavior, accessibility contract and responsive layout.
3. The menu is an original TRTT design. It does not copy another service's name, logo, artwork, CSS or proprietary assets.
4. Categories are: Explore TRTT, Travel & Guides, Tools & SaaS, News & Media, DR-DK OS & Projects, Community.
5. The shared menu supports keyboard operation, semantic navigation, visible focus, reduced-motion preferences, mobile layouts and client-side filtering.
6. Site adapters load the canonical public JSON catalogue over HTTPS and retain a safe built-in fallback. They must validate destination URLs and render text with DOM text APIs (never inject catalogue HTML).
7. A GitHub merge updates the source of truth only. It does not publish to Blogger, Vercel, Cloudflare or any production host. Hosting integration requires an independently reviewed adapter/configuration and separate deployment approval.
8. Do not list unverified host URLs, private repositories or confidential destinations in the public menu.

## Nine-repository application

This contract is copied into each designated repository as a local governance reference. The canonical menu catalogue is maintained here; site-capable repositories may carry a versioned adapter. Archive, vault and warehouse repositories retain the contract/catalogue for discoverability but do not gain an unintended public website surface.

## Evidence labels

- PASS: command or service operation completed and evidence was read back.
- FAIL: a tested assertion or operation failed.
- NOT TESTED: no valid execution evidence exists.
- BLOCKED: an exact permission, owner decision, credential or runtime dependency prevents execution.

No live production publishing or deployment is authorized by this document.
