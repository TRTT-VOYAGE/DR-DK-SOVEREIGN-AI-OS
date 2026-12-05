# TRTT Voyage — Unified GitHub Portfolio Architecture

- Project: DR-TRTT-OPS-001
- Prepared: 2026-11-29
- Status: inventory-backed proposal; no repository histories or files have been merged, moved, archived, or deleted.
- Central hub: https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-

## Meaning of “one”

Use one portfolio, one navigation registry, one operating standard, and one cross-repository status view. Keep each product's source code and Git history in its own repository. This federated model avoids destructive monorepo migration, duplicate copies, broken deployment paths, licence confusion, and accidental exposure of private material.

## Verified TRTT-focused repositories

The following repository names were returned by the connected GitHub repository inventory or confirmed in the existing project state. Visibility below is stated only where current inventory evidence exists; items marked “recheck” require a fresh exact metadata read before operational use.

| Repository | Portfolio role | Visibility / evidence |
|---|---|---|
| TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6- | Central control plane, decisions, append-only memory, portfolio registry | Private; verified 2026-11-29 |
| TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT | Private operational records and recovery material | Private; verified 2026-11-29 |
| DR-DK-SOVEREIGN-AI-OS | Sovereign AI OS / product factory architecture | Private; verified 2026-11-29 |
| TRTTVOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER | Blog theme, design QA and incremental update work | Public; verified in prior GitHub inspection; recheck metadata before changes |
| TRTT-VOYAGE-NEWS-MY-FIRST-PROJECT | News project / early implementation | Public; returned by inventory |
| TRTT-VOYAGE-BLOGGER-BACK-UP | Blogger backup artifacts | Public; returned by inventory |
| TRTT-VOYAGE-MUSE-GIFT | Separate Muse creative/learning project | Public; returned by inventory |
| TRTT-VOYAGE-MUSE-DIARY | Separate Muse diary project | Public; returned by inventory |
| TRTT-VOYAGE-RISE-FROM-ASHES-STUDIO | Separate writing studio | Public; returned by inventory |
| TRTT-VOYAGE-DIAMOND-KING---TRTT-MAGIC-HTML | Legacy TRTT Magic HTML / historical reference | Public; returned by inventory |
| TRTT-VOYAGE-AFFILIATE-COMPASS | Affiliate research/tool project | Public; returned by inventory |
| TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING- | Learning journey / documentation | Public; returned by inventory |
| TRTT-VOYAGE-ASHES-FALL-KING | Separate creative/experimental project | Public; returned by inventory |
| TRTT-VOYAGE-AI | AI project / experiments | Public; returned by inventory |
| abu-taher | Personal/identity repository under the TRTT-VOYAGE account | Public; returned by inventory |

## Inventory caveat

The connected account inventory returned 100 repositories in the first page. Many additional entries are upstream software mirrors, forks, coursework, or generic dependencies (for example large framework/AI infrastructure repositories). They are not automatically classified as original TRTT products. The inventory endpoint did not return further pages in this run, and the separate Cocvghuj owner filter returned zero. Therefore this is a verified first-pass portfolio, not a claim that every repository across every GitHub account has been enumerated.

The older six-repository registry is now stale: several repository names and visibility claims no longer match current GitHub metadata. Use this file as the current routing reference until a complete multi-page inventory is available. Do not copy private Vault content into public repositories.

## Target architecture

1. Command Center (control plane): portfolio index, project status, decisions, memory trace, standards, PR links.
2. Private Vault (restricted knowledge plane): sensitive internal records only; no secrets in commits or logs.
3. Sovereign AI OS (platform plane): engine contracts, product factory and shared runtime architecture.
4. Product repositories (execution plane): News/site, blog theme, AI tools, affiliate tools, Muse projects and studio projects remain independently deployable.
5. Legacy/archive plane: historical HTML and superseded experiments remain read-only until an explicit migration plan is approved.

## Shared standards to converge on

- Every active repository has a README with purpose, status, owner, setup, test command, security notes and deployment boundary.
- Add a small machine-readable trtt-project.yml manifest to each active first-party repository after its contents are inspected.
- Use common labels and PR template conventions; all changes use feature branches and PRs.
- Central registry records repo URL, role, visibility, default branch, last checked date, active PRs, CI state and deployment status.
- Shared code is extracted only when at least two active projects genuinely need it; use versioned packages or Git submodules only after dependency and licence review.
- Keep secrets repository-scoped and never copy them between projects.
- No automatic mass-merge, repository deletion, rename, archive, visibility change, or history rewrite.

## Phased implementation

- Phase 1 — DONE IN THIS PR: establish this corrected inventory and federated architecture proposal in the Command Center.
- Phase 2 — NEXT: inspect each first-party repository README, AGENTS.md, branch, open PRs, workflows, licences and tests; classify it as active product, support project, learning, upstream mirror, or archive.
- Phase 3 — AFTER INSPECTION: open one focused PR per eligible repository adding the shared manifest and minimal standard docs. Never bulk-edit uninspected repositories.
- Phase 4 — LATER: wire the central dashboard to repository metadata and CI/PR status; no secret values or private source contents are copied into it.
- Phase 5 — OWNER REVIEW: decide whether any genuinely duplicate repositories should be consolidated. Preserve original histories and redirects; do not delete sources.

## Verification and limits

- PASS: central Command Center, Private Vault and Sovereign AI OS identities/visibility were verified in the current GitHub state review.
- PASS: first-page inventory returned the listed additional TRTT-focused repository names and public visibility.
- NOT VERIFIED: exhaustive inventory across all pages/accounts; old repo aliases; per-repository workflow health; all repository licences; whether any two projects are safe to combine.
- NOT TESTED: code migration, builds, deployment, GitLab, Blogger, Telegram and production behavior.
