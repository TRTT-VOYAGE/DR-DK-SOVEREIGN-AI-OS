# Nine-repository identity and separation contract

**Project:** DR-TRTT-OPS-001  
**Owner:** TRTT-VOYAGE  
**Canonical registry:** `registry/nine-repository-owner-map.json`  
**Verification date:** 2026-12-05

## Non-negotiable identity rule

These are nine independent GitHub repositories, not nine folders in one repository. A repository is identified only by its exact `owner/name` and immutable GitHub repository ID. Similar names, shared files, shared branding, or a common owner never make two repositories interchangeable.

Before any repository operation, resolve and verify:
1. Exact `owner/name`
2. Immutable GitHub repository ID
3. Default branch
4. Visibility and archived state
5. The task's allowed path and operation scope

If any identifier conflicts with the canonical registry, stop writes and reconcile live GitHub metadata first. Never silently correct spelling, infer an alias, or substitute a similarly named repository.

## The nine separate identities

| # | Exact repository | GitHub repository ID | Sole primary responsibility |
|---|---|---:|---|
| 1 | [TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE) | 1397728099 | Public website, content/news drafts, Blogger handoff and publishing assets |
| 2 | [TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) | 1475803227 | Parent governance control plane, canonical registry, task policy and OS memory |
| 3 | [TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-) | 1471727658 | Operator command desk, trigger interface, navigation and command/evidence views |
| 4 | [TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-) | 1474749756 | Human–AI learning journal, milestones and project journey documentation |
| 5 | [TRTT-VOYAGE/DR-DK-SAAS-NEW](https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW) | 1475402329 | Independent browser tools and SaaS product portfolio |
| 6 | [TRTT-VOYAGE/ABU-TAHER](https://github.com/TRTT-VOYAGE/ABU-TAHER) | 529331693 | Founder public profile, portfolio and evidence presentation |
| 7 | [TRTT-VOYAGE/DK-IDEAS-GODOWN](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN) | 1474891277 | Private ideas warehouse and research intake; ideas require review before promotion |
| 8 | [TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT) | 1471738231 | Continuity and recovery vault for restricted operational material |
| 9 | [TRTT-VOYAGE/TRTT-VOYAGE-ALL-BACK-UP](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-BACK-UP) | 1471725091 | Backup/recovery copy; never assume it is synchronized or restore-ready |

## Separation rules

- **One task, one target by default.** Every write request must resolve to one exact repository ID and a scoped path list.
- **No fuzzy repository matching.** Never use a short label such as “Vault”, “Backup”, “Command Center”, or “SaaS” to choose a write target without resolving it to the exact registered identity.
- **No cross-repository assumptions.** A file, branch, PR, workflow, secret, test result, permission, deployment, or readiness score in one repository proves nothing about another.
- **No silent copying.** Do not copy code, memory, credentials, personal data, assets, or configuration between repositories unless the task explicitly authorizes the source, destination, files, provenance/licence review, and target branch/PR.
- **No write fan-out by default.** Multi-repository tasks require a manifest listing each repository ID, exact paths, operation scope, branch, PR, tests and read-back evidence independently.
- **Separate change control.** Each repository receives its own feature branch, PR, checks and read-back. A merge in one repository never implies a merge in another.
- **Separate readiness.** Scores are calculated per repository using the same 100-point rubric. Never transfer readiness points or CI evidence between repositories.
- **Separate memory.** Keep repository-native decisions in that repository. The OS memory log records dated cross-repository decisions and evidence pointers only; it is append-only.
- **Parent OS is not a monorepo.** DR-DK SOVEREIGN AI OS governs and indexes the network; it does not absorb the other eight repositories or imply their runtime is connected.
- **Backup is not source of truth.** ALL-BACK-UP is a recovery target until backup integrity and restore are tested.

## Security exception — Private Vault visibility

On 2026-12-05, live GitHub metadata reports repository ID `1471738231` (`TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT`) as **PUBLIC**, while its README describes a private/restricted vault. This is a confirmed visibility mismatch. No visibility change was made. Owner/security review is required; do not place secrets or sensitive private material in this repository while it remains public.

## Current status and evidence

- All nine exact owner/name pairs and repository IDs were resolved from live GitHub search.
- All nine currently report default branch `main` and `archived=false`.
- Current visibility: public — ALL-LIVE, Command Center, Learning Journey, ABU-TAHER, Private Vault; private — DR-DK OS-AI, DR-DK-SAAS-NEW, DK-IDEAS-GODOWN, ALL-BACK-UP.
- Current open PRs are recorded per repository in the canonical JSON registry. PR status is never inferred from another repository.
- Runtime cross-repository orchestration is **NOT TESTED** by this documentation/registry change.

## Change-control policy

This contract is documentation and registry policy, not a permission grant. It does not authorize direct writes to `main`, force-push, deletion, secret access/export, visibility changes, production deployment, or publishing. Use a feature branch and PR; require the applicable checks and approvals.
