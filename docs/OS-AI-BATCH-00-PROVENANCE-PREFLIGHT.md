# Batch 00 — ten-repository provenance and licence preflight

Date: 2026-12-08  
Control plane: `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`  
Inventory: 251 owner-scoped forks; batch 0 is the first ten canonical `owner/name` entries.

## Scope and method

Read-only preflight of each selected repository's live GitHub owner metadata, default branch, root README, and root `LICENSE` where present. This is not a full source, dependency, workflow, branch-protection, security, or runtime audit. The GitHub repository metadata connector used for this review does not expose the fork `parent` object; therefore exact parent repository IDs and upstream commit relationships remain NOT VERIFIED unless independently visible in repository source text.

## Batch 0 evidence

| Repository | Default branch | Licence evidence | Provenance / risk note | Current gate |
|---|---|---|---|---|
| `TRTT-VOYAGE/ABU-TAHER` | `main` | Root MIT text explicitly limits the grant to first-party work by Abu Taher/contributors; third-party assets remain under their own terms | Founder profile repository; parent identity not verified. Registry status is `pilot_candidate`, not enrolled | BLOCKED — four reviews still required |
| `TRTT-VOYAGE/AFFiNE` | `canary` | Root `LICENSE` delegates most content to `LICENSE-MIT`, but excludes backend and native paths; `packages/backend/server/LICENSE` contains an AFFiNE Enterprise Edition subscription licence | Do not assume the whole tree is MIT. README identifies the AFFiNE project and upstream badge identity; exact fork parent metadata not verified | BLOCKED — mixed licensing and four reviews required |
| `TRTT-VOYAGE/ARTEX` | `main` | Root GNU AGPL v3 | README badges identify `BaaRai/ARTEX`; root `SECURITY.md` exists and says support is limited to the latest official release line. Offensive-security capability requires a strict authorized-target boundary | BLOCKED — four reviews and capability/scope review required |
| `TRTT-VOYAGE/AntennaPod` | `develop` | Root GNU GPL v3 | README identifies the official AntennaPod Android podcast manager and links to `AntennaPod/AntennaPod`; exact fork parent metadata not verified | BLOCKED — four reviews required |
| `TRTT-VOYAGE/AutoGPT` | `master` | Root `LICENSE` states `autogpt_platform` is Polyform Shield; code outside that directory is MIT | Separate licensing by path must be preserved. Root `SECURITY.md` exists. Do not copy the whole repository under a single MIT assumption | BLOCKED — path-level licence and four reviews required |
| `TRTT-VOYAGE/AvaTax-Calc-REST-PHP` | `master` | Root Apache License 2.0 | README describes an Avalara AvaTax REST PHP sample and says authentication requires an account number and licence key in test files. Secret-pattern and provenance review required before any code reuse | BLOCKED — four reviews and credential scan required |
| `TRTT-VOYAGE/BPB-Worker-Panel` | `main` | Root GNU GPL v3 | README describes proxy/DNS configuration functionality. Security, privacy, operational and upstream provenance review required before any deployment or reuse | BLOCKED — four reviews required |
| `TRTT-VOYAGE/C4-PlantUML` | `master` | Root MIT | README badge and links identify `plantuml-stdlib/C4-PlantUML`; preserve copyright and MIT notice | BLOCKED — four reviews required |
| `TRTT-VOYAGE/CLI-Anything` | `main` | Root Apache License 2.0 | README badges identify `HKUDS/CLI-Anything`; agent-native CLI integrations need capability and command-execution boundary review | BLOCKED — four reviews required |
| `TRTT-VOYAGE/COMP3206MachineLearningLabs` | `master` | No root `LICENSE`, `LICENSE.md`, `LICENSE.txt`, or `COPYING` found | README describes course machine-learning lab MATLAB code and LaTeX reports. Author/course rights and exact source provenance are unclear | BLOCKED — licence/provenance unresolved |

## Live metadata evidence

All ten repositories exist under owner `TRTT-VOYAGE`, are public, unarchived, and returned admin/maintain/push/pull permissions for the connected owner identity. `ABU-TAHER` reports `allow_auto_merge=true`; the other nine report false. This repository setting does not prove branch protection or required-check configuration. Branch protection and required reviewers/checks were not inspected in this preflight.

The inventory currently marks ABU-TAHER as `pilot_candidate`; the other nine are `discovered_not_enrolled`. All ten still require:
- `origin_and_license_review=passed`
- `permissions_review=passed`
- `security_review=passed`
- `capability_contract=passed`
- `integration_status=enrolled`
- `runtime_enabled=true`
- explicit `health_audit_pr` allowlisting

No repository was enrolled or modified. No Actions dispatch, receiver installation, PR creation in target repositories, default-branch write, merge, secret access, deployment, or publication was performed.

## Test and runtime status

- Repository-local tests: NOT TESTED.
- CI on the ten target repositories: NOT TESTED.
- Branch protection / rulesets / required reviews: NOT VERIFIED.
- Exact fork parent IDs and fork-point commits: NOT VERIFIED by the available repository metadata response.
- Receiver rollout and health-report PRs: NOT TESTED.
- Application-source upgrades: NOT IMPLEMENTED by the current receiver worker.

## Decision

**Batch 0 remains BLOCKED.** The licence findings above are preliminary evidence, not completed legal approval. Do not set any review gate to passed or enable runtime until exact parent/upstream identity, source diff, full licence obligations, security configuration, default-branch CI, permissions, and a narrow capability contract are individually verified.

## Source files inspected

- [ABU-TAHER README](https://github.com/TRTT-VOYAGE/ABU-TAHER/blob/main/README.md) · [MIT scope](https://github.com/TRTT-VOYAGE/ABU-TAHER/blob/main/LICENSE)
- [AFFiNE README](https://github.com/TRTT-VOYAGE/AFFiNE/blob/canary/README.md) · [root licence](https://github.com/TRTT-VOYAGE/AFFiNE/blob/canary/LICENSE) · [MIT licence](https://github.com/TRTT-VOYAGE/AFFiNE/blob/canary/LICENSE-MIT) · [backend/server EE licence](https://github.com/TRTT-VOYAGE/AFFiNE/blob/canary/packages/backend/server/LICENSE)
- [ARTEX README](https://github.com/TRTT-VOYAGE/ARTEX/blob/main/README.md) · [AGPL licence](https://github.com/TRTT-VOYAGE/ARTEX/blob/main/LICENSE) · [security policy](https://github.com/TRTT-VOYAGE/ARTEX/blob/main/SECURITY.md)
- [AntennaPod README](https://github.com/TRTT-VOYAGE/AntennaPod/blob/develop/README.md) · [GPL licence](https://github.com/TRTT-VOYAGE/AntennaPod/blob/develop/LICENSE)
- [AutoGPT README](https://github.com/TRTT-VOYAGE/AutoGPT/blob/master/README.md) · [path-specific licence terms](https://github.com/TRTT-VOYAGE/AutoGPT/blob/master/LICENSE) · [security policy](https://github.com/TRTT-VOYAGE/AutoGPT/blob/master/SECURITY.md)
- [AvaTax README](https://github.com/TRTT-VOYAGE/AvaTax-Calc-REST-PHP/blob/master/README.md) · [Apache licence](https://github.com/TRTT-VOYAGE/AvaTax-Calc-REST-PHP/blob/master/LICENSE)
- [BPB Worker Panel README](https://github.com/TRTT-VOYAGE/BPB-Worker-Panel/blob/main/README.md) · [GPL licence](https://github.com/TRTT-VOYAGE/BPB-Worker-Panel/blob/main/LICENSE)
- [C4-PlantUML README](https://github.com/TRTT-VOYAGE/C4-PlantUML/blob/master/README.md) · [MIT licence](https://github.com/TRTT-VOYAGE/C4-PlantUML/blob/master/LICENSE)
- [CLI-Anything README](https://github.com/TRTT-VOYAGE/CLI-Anything/blob/main/README.md) · [Apache licence](https://github.com/TRTT-VOYAGE/CLI-Anything/blob/main/LICENSE)
- [COMP3206MachineLearningLabs README](https://github.com/TRTT-VOYAGE/COMP3206MachineLearningLabs/blob/master/README.md) · root licence candidates returned 404 for `LICENSE`, `LICENSE.md`, `LICENSE.txt`, and `COPYING`
