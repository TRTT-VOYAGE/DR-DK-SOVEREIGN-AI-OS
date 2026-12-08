# Batch 02 — ten-repository provenance and rights preflight

Date: 2026-12-08
Control plane: `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`
Registry snapshot: `ab44991c0586fe9bb00c2a5eccd752ab8819f9ce`
Batch contract: deterministic alphabetical `BATCH_10`, zero-based batch index 2 (inventory indices 20–29).
Audit branch: `audit/t66-batch-02-provenance-preflight`

## Scope and method

Read-only preflight of ten owner-scoped repositories. Live GitHub repository API metadata was checked for owner, visibility, default branch, archived status, fork flag, parent and source repository. Root README and root licence-file inventory were checked; where a root LICENSE existed, its text header was fetched. This is a provenance/rights preflight, not a source-code, dependency, workflow, security-alert, branch-protection, build, or runtime audit.

All ten repositories resolve to owner `TRTT-VOYAGE`, are public and unarchived, and returned admin/maintain/push permissions. All ten are GitHub forks; parent/source relationships are recorded below. No target repository was modified.

## Batch 02 evidence

| Repository | Default branch | Verified parent → source | Rights evidence | Review observations | Gate |
|---|---|---|---|---|---|
| `TRTT-VOYAGE/DietPi` | `dev` | `MichaIng/DietPi` → `MichaIng/DietPi` | Root GNU GPL-2.0; GitHub API SPDX `GPL-2.0` | Debian-based OS for SBCs with broad install/configuration and networking/service surface. Requires full source/security/dependency review and upstream sync strategy before any automation | BLOCKED — full capability/security review |
| `TRTT-VOYAGE/ECC` | `main` | `affaan-m/ECC` → `affaan-m/ECC` | Root MIT; copyright Affaan Mustafa 2026 | Agent harness / skills / tool configuration repository with extensive agent and plugin surface. Must review executable instructions, tool permissions, workflow and third-party bundled content before adoption | BLOCKED — agent/tool capability and third-party provenance review |
| `TRTT-VOYAGE/ExData_Plotting1` | `master` | `rdpeng/ExData_Plotting1` → `rdpeng/ExData_Plotting1` | No root LICENSE, LICENSE.txt or COPYING file found in root listing; GitHub API licence field absent | README describes a Coursera Exploratory Data Analysis assignment using UCI household electricity data and course-hosted dataset. No reuse/redistribution permission established | BLOCKED — licence and data/course rights |
| `TRTT-VOYAGE/Ghost-Downloader-3` | `main` | `XiaoYouChR/Ghost-Downloader-3` → `XiaoYouChR/Ghost-Downloader-3` | Root GNU GPL-3.0; GitHub API SPDX `GPL-3.0` | Download manager with browser extension, proxy-provider references, scripts, tests and bundled distribution assets. Review network destinations, extension permissions, bundled binaries/assets and security model before integration | BLOCKED — downloader/network/security and bundled-asset review |
| `TRTT-VOYAGE/HTMLpaper` | `master` | `knsv/HTMLpaper` → `philer/HTMLpaper` | No root LICENSE, LICENSE.txt or COPYING file found; GitHub API licence field absent | README describes a CSS framework for printable HTML documents and credits Computer Modern web-font context externally. Parent/source mismatch requires provenance clarification; font and example PDF rights need review | BLOCKED — licence, parent/source mismatch and font/PDF rights |
| `TRTT-VOYAGE/IPSender` | `master` | `jwasham/IPSender` → `iordic/IPSender` | Root MIT; copyright Jordi Castelló 2016 | README explicitly instructs users to place mail login credentials in `mail.json` and base64-encode a password. Do not run or inspect credential values; redesign/replace this credential pattern before any use. Repository contains `mail.json` | BLOCKED — credential-handling security review |
| `TRTT-VOYAGE/JavaGuide` | `main` | `Snailclimb/JavaGuide` → `Snailclimb/JavaGuide` | Root Apache-2.0 | Large Chinese/English educational content project; README links to official upstream and states original articles should retain source attribution. Review embedded images, article-specific notices, external assets and attribution requirements before content reuse | BLOCKED — content-level rights/attribution review |
| `TRTT-VOYAGE/JavaScript30` | `master` | `wesbos/JavaScript30` → `wesbos/JavaScript30` | No root LICENSE, LICENSE.txt or COPYING file found; root README is lowercase `readme.md`; GitHub API licence field absent | Thirty educational JavaScript exercise folders. No blanket licence permission established by repository metadata; course/media/solution assets need separate rights review | BLOCKED — licence and course-material rights |
| `TRTT-VOYAGE/LibreTV` | `main` | `LibreSpark/LibreTV` → `LibreSpark/LibreTV` | Root AGPL-3.0; GitHub API SPDX `AGPL-3.0` | README describes an online video aggregation/search/player, HLS/IPTV, remote source lists and proxy endpoints. Review source-provider authorization, copyright/territorial restrictions, user privacy, SSRF/proxy boundaries and AGPL obligations before any deployment or integration | BLOCKED — legal, privacy and proxy/security review |
| `TRTT-VOYAGE/MoonTV` | `main` | `samqin123/MoonTV` → `samqin123/MoonTV` | Root MIT; copyright senshinya 2025 | README describes a cross-platform video aggregation player with multiple content sources, streaming, cloud sync and ad-segment skipping. Review source authorization, copyright/territorial restrictions, privacy, remote provider trust and deployment boundaries | BLOCKED — legal, privacy and source-provider/security review |

## Provenance and registry reconciliation

The live GitHub API exposed exact `fork=true`, `parent.full_name`, `source.full_name`, default branch, visibility and pushed-at metadata for all ten. Parent/source mismatch was observed for HTMLpaper (`knsv/HTMLpaper` parent versus `philer/HTMLpaper` source) and IPSender (`jwasham/IPSender` parent versus `iordic/IPSender` source). Preserve both values; do not normalize or overwrite them without further evidence.

The pre-existing registry snapshot is `ab44991c0586fe9bb00c2a5eccd752ab8819f9ce`. This audit did not change inventory records, enrollment state, runtime flags, allowlists, or target repositories.

## Verification status

- Owner, public visibility, unarchived status, fork status, parent/source and default branch: observed for all ten via live GitHub API.
- README and root licence inventory: inspected for all ten.
- Root licence text headers: fetched for DietPi, ECC, Ghost-Downloader-3, IPSender, JavaGuide, LibreTV and MoonTV.
- Exact fork-point commit SHAs: NOT TESTED.
- Full source diff, dependency tree/SBOM, embedded assets and licence compatibility: NOT TESTED.
- Branch protection, rulesets, Actions, CodeQL, secret scanning and security alerts: NOT TESTED.
- Repository-local tests/builds: NOT TESTED.
- Receiver installation, workflow dispatch, health PRs and application-source upgrades: NOT TESTED.
- No target repository changed; no workflow dispatched; no secrets or credential values accessed; no deployment or publication.

**Batch 02 remains BLOCKED for rollout.** These ten repositories must remain inspect/dry-run only until each repository's rights, capability, security and operational gates are independently reviewed. A visible licence file is not proof that every embedded asset or dataset is covered.
