# T-4 — Godown to OS-AI Idea Promotion Pipeline

**Owner:** Abu Taher  
**AI collaborator:** Diamond King  
**Control plane:** DR-DK SOVEREIGN AI OS 👑💎  
**Date:** 2026-12-04  
**Status:** Governance and inventory contract; full 226-fork audit and product promotion are still in progress.

## 1. System boundaries

- **First-party repositories:** maintain accurate README, clear project role, release status and shared evidence standard. Keep each repository's source history and license independent.
- **Private Ideas Godown:** intake registry, private research notes, provenance records and selected immutable source snapshots. It is not a public showroom or production runtime.
- **DR-DK OS-AI:** central governance and orchestration. It classifies, deduplicates, checks rights/security, approves scoped plans and routes implementation work to the correct first-party repository.
- **Showroom:** public catalogue of tested products with current status, documentation, privacy notes and verified live URLs.
- **Blog/news/theme:** editorial and publishing surfaces. News requires sourced facts; Blogger theme changes require backup, staging and explicit production authorization.

## 2. Current repository inventory evidence

The 2026-12-04 GitHub search snapshot contains **236 unique TRTT-VOYAGE repositories**: **10 non-fork** and **226 fork** candidates. The private Godown stores the complete fork register with repository URLs, default branches, reported sizes and preservation states.

Ten fork content snapshots are already present in `modules/forked/`. The GitHub API-reported combined size of the 226 fork repositories is approximately **98.25 GB**. A full duplicate of all 226 repositories inside one GitHub repository is therefore not a safe storage plan. The remaining 216 forks stay intact in their existing GitHub repositories and are indexed from the private Godown; they are not falsely reported as copied.

The 10 non-fork repositories were audited for README work. Eight now have README updates merged and read back. Two repositories are empty and remain blocked from a PR-first README update until an initial commit/feature-branch base exists; no direct push to `main` was used.

## 3. Immutable fork preservation

For each fork, record:

1. Exact source repository URL and repository ID.
2. GitHub `fork=true`, upstream parent and source repository.
3. Default branch and exact source commit SHA.
4. Complete tree inventory and file count.
5. LICENSE, NOTICE, copyright and SPDX evidence.
6. GitHub-reported size and any LFS usage.
7. Destination snapshot path or reference-only state.
8. Archive/hash integrity evidence where a full snapshot is stored.

**Do not modify source forks.** No refactor, formatting, line-ending normalization, file deletion, workflow activation, rename or commit is permitted in a source fork as part of intake. If a snapshot is made, preserve source file bytes and put provenance metadata beside the imported tree, not inside it. Missing or unclear licenses block reuse, not preservation as a reference.

## 4. Ten-repository review batches

Process ten forks per batch:

`DISCOVER → VERIFY FORK/PARENT → PIN COMMIT → INVENTORY TREE → CHECK LICENSE → PRESERVE/REFERENCE → EXTRACT IDEA → DEDUPLICATE → SECURITY REVIEW → VALUE TRIAGE → OWNER APPROVAL`

A candidate is not an approved product. For every candidate, record:

- Problem and target user.
- Idea summary grounded in source documentation.
- Source and upstream provenance.
- Rights and reuse constraints.
- Existing Godown duplicates checked.
- Security, privacy, dependency and maintenance risks.
- Feasibility, effort and product value.
- Recommended destination repository and acceptance criteria.

Use explicit states: `PASS`, `FAIL`, `NOT TESTED`, `NOT VERIFIED`, `BLOCKED`, `IDEA`, `IN REVIEW`, `APPROVED FOR IMPLEMENTATION`.

## 5. OS-AI promotion contract

Only selected, rights-cleared, deduplicated and security-reviewed ideas move from Godown into OS-AI. OS-AI creates a decision/specification record and a bounded implementation plan. The implementation occurs in the correct first-party repository on a feature branch with a PR, tests and read-back evidence.

A PR merge is not a product release. A successful build is not a production deployment. A preview is not a live service. Do not copy upstream code merely because a fork is owned by TRTT; ownership of the fork does not grant ownership of upstream code.

## 6. Showroom admission

A product can be labelled **LIVE VERIFIED** only when it has:

- A distinct implementation repository and release commit/tag.
- Verified license/provenance and attribution.
- Passing relevant tests/build and security checks.
- Privacy/data-handling documentation and no committed secrets.
- Accessible, responsive core user journey.
- Actual production URL checked from the public internet.
- Owner release authorization and rollback instructions.

Otherwise use truthful labels such as `IDEA`, `IN REVIEW`, `IN DEVELOPMENT`, `TESTED`, `PREVIEW`, `PAUSED` or `BLOCKED`.

## 7. Blog, news and theme

- News: primary sources first, event date versus publication date, second-source corroboration for material claims, fact/analysis separation, corrections and no fabricated details.
- Tools/SaaS: privacy, security, accessibility, input validation, dependency health and production smoke tests before showroom promotion.
- Blogger theme: preserve the production export, test candidate XML in a separate staging blog, check widgets/navigation/posts/mobile/desktop/SEO/accessibility/performance, then request production authorization. Never treat a GitHub XML file or Vercel preview as proof of Blogger theme import.

## 8. Cross-platform resilience status

- **GitHub:** current primary source history and PR review platform.
- **GitLab:** an existing private newsbot project is a completed one-time GitHub import, not a verified live mirror. Its main commit is dated 2026-11-20, while the current GitHub main has newer commits from 2026-12-04. Commit parity and automatic synchronization are **NOT VERIFIED**.
- **Vercel:** the connected TRTT Voyage project is linked to `TRTT-VOYAGE-ALL-LIVE`, but its latest production deployment is **ERROR** and the project live flag is false. Vercel reports the Hobby plan limit of 12 Serverless Functions; the repository currently has 17 files under `api/`. Resolve this with a tested function-router consolidation or a separately authorized plan change. Do not claim the Vercel production site is live until a READY deployment and domain check pass.
- **Cloudflare:** no Cloudflare connector or verified zone/account connection is available in this execution context. DNS, Pages, Workers and R2 status are **NOT VERIFIED**; do not make DNS changes or claim backup status.

Keep GitLab mirrors private where the source is private. Keep secrets in provider-managed secret stores; never put token values in this document, source files, commits, public READMEs or logs. A second project is not a backup until commit parity and a restore test are recorded.

## 9. Execution safety

- Feature branches and PRs; no direct push to `main`.
- Scoped PR merges may proceed under the Owner's standing delegation only after checking target, diff, required checks and mergeability.
- Stop for failed checks, conflicts, branch protection, unclear scope, private-data exposure, secrets, destructive changes, DNS, production publishing or deployment authorization.
- No production deploy, Blogger publish, Cloudflare DNS change or credential mutation is authorized by this document.

## 10. Immediate next batches

1. Verify parent, source commit, license and LFS for the first 10 fork references not already snapshotted.
2. Capture exact idea cards and deduplicate against Godown.
3. Promote only approved candidates into OS-AI decision records.
4. Build selected tools/SaaS in their designated first-party repositories.
5. Fix Vercel function-count failure and verify GitLab backup parity before describing cross-platform resilience as operational.
