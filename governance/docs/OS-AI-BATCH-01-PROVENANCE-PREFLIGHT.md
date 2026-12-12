# Batch 01 — ten-repository provenance and licence preflight

Date: 2026-12-08  
Control plane: `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`  
Registry snapshot: `ab44991c0586fe9bb00c2a5eccd752ab8819f9ce`  
Batch contract: deterministic alphabetical `BATCH_10`, zero-based batch index 1.

## Scope

Read-only review of the next ten canonical inventory entries. Inspected live repository owner metadata, default branch, README, and root `LICENSE` where present. This is not a full source diff, dependency, workflow, branch-protection, security, or runtime audit. The available repository metadata response did not expose a `parent` object or a `fork` boolean, so exact parent repository IDs and fork-point commits remain NOT VERIFIED.

## Batch 01 evidence

| Repository | Default branch | Licence / rights evidence | Provenance and special constraints | Gate |
|---|---|---|---|---|
| `TRTT-VOYAGE/CS-Notes` | `master` | No root `LICENSE` file found at the checked path | README links to `CyC2018/CS-Notes`; substantial Chinese-language educational notes and third-party hosted assets. Absence of a root licence means no reuse permission established | BLOCKED — licence and exact parent provenance |
| `TRTT-VOYAGE/Casper` | `master` | Root MIT text names Ghost Foundation, copyright 2013–2016 | README identifies Casper as the default theme for Ghost and links to `TryGhost/ghost`; preserve Ghost Foundation attribution and notices | BLOCKED — parent identity and all review gates |
| `TRTT-VOYAGE/Claude-BugHunter` | `main` | Root MIT text names Sachin Sharma, copyright 2026 | README describes an 85-skill bug-hunting/red-team bundle and external security testing workflows. Any future integration must be limited to authorized targets and a tightly scoped, non-executing capability contract | BLOCKED — parent identity, security and capability review |
| `TRTT-VOYAGE/Complete-Python-3-Bootcamp` | `master` | No root `LICENSE` file found at the checked path | README states course files for the Udemy Complete Python 3 Bootcamp and copyright by Pierian Data Inc. No redistribution or reuse permission established | BLOCKED — rights-holder permission and provenance |
| `TRTT-VOYAGE/DK-IDEAS-GODOWN` | `main` | Proprietary first-party materials notice; expressly excludes third-party material | Private idea/reference warehouse. README states third-party forks/snapshots keep their own licences. Repository itself is an internal designated workspace, not a candidate for receiver rollout as an ordinary third-party fork | BLOCKED — classify as internal/core workspace; preserve private boundary |
| `TRTT-VOYAGE/DO180-apps` | `master` | No root `LICENSE` file found at the checked path | README only says “DO180 Repository for Sample Applications”; origin, author, and redistribution rights unresolved | BLOCKED — provenance and licence |
| `TRTT-VOYAGE/DR-DK-SAAS-NEW` | `main` | MIT applies only to first-party work by Abu Taher/contributors with rights; third-party materials excluded | Internal SaaS/product workspace. README identifies TRTT Voyage Free Tools and 30 standalone HTML tools; registry currently labels it as a discovered fork, which requires classification review rather than automatic third-party rollout | BLOCKED — classify as internal/core workspace; source inventory and third-party rights |
| `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` | `main` | Same first-party-scoped MIT boundary | This control-plane repository is already labelled `core_repository` in the registry. It must not be processed as an ordinary receiver target in its own fleet | BLOCKED — exclude self-target from rollout |
| `TRTT-VOYAGE/DeepTutor` | `main` | Root Apache License 2.0 | README identifies `HKUDS/DeepTutor` and a lifelong personalized tutoring application. Preserve Apache notices and assess model/data/dependency and privacy boundaries before any capability integration | BLOCKED — parent identity and full review gates |
| `TRTT-VOYAGE/DefinitelyTyped` | `master` | MIT project licence; individual definition files retain respective contributor copyrights | README explicitly prohibits coding agents from submitting make-work PRs and requires user confirmation of actual personal consumption; it also prohibits multiple PRs to the upstream project. No PR was sent to this target. Treat as reference-only unless a real project dependency and exact use case are established | BLOCKED — upstream contribution restrictions and capability/use-case review |

## Live metadata

All ten names resolve to repositories owned by `TRTT-VOYAGE`, are unarchived, and returned admin/maintain/push permissions. Visibility: nine public, one private (`DK-IDEAS-GODOWN`). Default branches are recorded above.

The registry currently labels all ten `is_fork=true`; nine are `discovered_not_enrolled`, while OS-AI is `core_repository`. The current metadata connector did not expose the upstream parent relationship or a reliable live fork boolean. Therefore, the presence of `is_fork=true` in the registry is not treated as independently verified parent provenance. The two internal product/control workspaces and the private Godown need explicit classification review before any fleet automation.

Every target currently remains limited to `allowed_operations=[inspect,dry_run]`. No enrollment or runtime enablement was changed.

## Source evidence

- [CS-Notes README](https://github.com/TRTT-VOYAGE/CS-Notes/blob/master/README.md)
- [Casper README](https://github.com/TRTT-VOYAGE/Casper/blob/master/README.md) · [MIT licence](https://github.com/TRTT-VOYAGE/Casper/blob/master/LICENSE)
- [Claude-BugHunter README](https://github.com/TRTT-VOYAGE/Claude-BugHunter/blob/main/README.md) · [MIT licence](https://github.com/TRTT-VOYAGE/Claude-BugHunter/blob/main/LICENSE)
- [Complete Python Bootcamp README](https://github.com/TRTT-VOYAGE/Complete-Python-3-Bootcamp/blob/master/README.md)
- [Private Ideas Godown README](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/blob/main/README.md) · [first-party / third-party rights notice](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/blob/main/LICENSE)
- [DO180 apps README](https://github.com/TRTT-VOYAGE/DO180-apps/blob/master/README.md)
- [DR-DK SaaS README](https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW/blob/main/README.md) · [first-party-scoped MIT licence](https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW/blob/main/LICENSE)
- [OS-AI README](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/blob/main/README.md) · [first-party-scoped MIT licence](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/blob/main/LICENSE)
- [DeepTutor README](https://github.com/TRTT-VOYAGE/DeepTutor/blob/main/README.md) · [Apache 2.0 licence](https://github.com/TRTT-VOYAGE/DeepTutor/blob/main/LICENSE)
- [DefinitelyTyped README and coding-agent contribution rules](https://github.com/TRTT-VOYAGE/DefinitelyTyped/blob/master/README.md) · [MIT licence](https://github.com/TRTT-VOYAGE/DefinitelyTyped/blob/master/LICENSE)

## Verification and decision

- Repository owner metadata: observed for all ten.
- README and root licence checks: completed to the scope described above.
- Exact fork parents / fork-point SHAs: NOT VERIFIED.
- Branch protection, rulesets, required reviewers, security alerts, secret scanning and CodeQL configuration: NOT TESTED.
- Repository-local tests and CI: NOT TESTED.
- Receiver rollout, health-report PRs and application-source upgrades: NOT TESTED.
- No target repository was modified; no workflow dispatched; no receiver installed; no target PR created; no secret read; no deployment or publication.

**Batch 01 remains BLOCKED.** The safe next step is to resolve exact upstream parent identity and rights for CS-Notes, Complete-Python-3-Bootcamp and DO180-apps; classify the internal repositories correctly; and finish security/capability reviews for the remaining projects. Do not mark any gate passed based only on README or licence presence.
