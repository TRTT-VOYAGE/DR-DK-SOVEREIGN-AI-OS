# GODOWN MASTER CATALOG — OS-AI Resource Register

**Project:** DR-DK SOVEREIGN AI OS 👑💎  
**Owner:** Abu Taher  
**Inventory date:** 2026-12-11  
**Purpose:** One authoritative navigation and intake index for the SaaS, products, tools, integrations, modules, workflows and reference resources documented in this repository.

> **Truth boundary:** This is a catalogue of repository paths and documented candidates, not proof that every item is deployed, connected, executable, licensed for commercial reuse, or production-ready. Use the linked source records for current evidence. Unknowns remain NOT VERIFIED.

## 1. Inventory summary

| Area | Recorded scope | Evidence / location |
|---|---:|---|
| OS-AI operating folders | 6 | [Folder directory data](../navigation/os-ai-directory.json) |
| Godown capability resources | 30 | [Resource module catalog](../registry/godown-resource-module-catalog.json) |
| Godown resource categories | 10 | [Module README](../integrations/godown-resource-modules/README.md) |
| Godown resource task router | 1 planning-only router | [Router specification](GODOWN-30-RESOURCE-CAPABILITY-ROUTER.md) |
| bKash payment reference snapshot | 1 candidate; 42 source/snapshot files preserved | [bKash snapshot](../integrations/payment-adapters/bkash-upstream-snapshot/) |
| TRTT-BUSINESS-OS ERP suite | 7 repositories; 6 pinned submodules + 1 security-held direct link | [ERP suite intake](../integrations/TRTT-BUSINESS-OS/README.md) |
| Product/workspace surfaces | Several documented; see section 3 | Individual product/app paths below |

Counts describe the records currently present in the cited inventories. They are not a count of live SaaS deployments.

## 2. OS-AI folder map — six operating folders and six app domains

The six operating folder names below are taken from `../navigation/os-ai-directory.json`. Application workspaces are physically grouped under `apps/workspaces/` into six domain folders.

| Category | Folders |
|---|---|
| Applications | `apps/` — six workspace domains under `apps/workspaces/` |
| Engine | `engine/` — AI brain, runtime, control plane and shared modules |
| Integrations | `integrations/` — external adapters and source boundaries |
| Resources | `resources/` — reusable assets, content, templates and wiki |
| Governance | `governance/` — policies, docs, registries, navigation and schemas |
| Operations | `operations/` — scripts, tests, probes and migrations |

For exact live links and grouped navigation, use the [searchable OS-AI Folder Directory](../navigation/os-ai-directory.html).

## 3. First-party products, SaaS and application surfaces

These are documented product/workspace surfaces found in the OS-AI README and directory. Their presence does not establish that each is deployed or fully functional.

| Product / surface | Repository path | Documented purpose | Status boundary |
|---|---|---|---|
| DR-DK Sovereign AI OS | repository root | Governance, orchestration, registries, approvals and evidence | Control-plane project; not a general-purpose computer OS |
| Diamond King Hub | `apps/workspaces/core-os/diamond-king-hub/` | Unified navigation and destination hub | UI/source presence; external destinations need separate verification |
| Kings Trigger Console | `apps/workspaces/core-os/kings-trigger-console/` | Mobile-first trigger console | UI presence is not proof of completed backend execution |
| Project Spawner | `apps/workspaces/core-os/project-spawner/` | Project creation/workflow surface | Inspect implementation and tests before claiming live operation |
| TRTT World Racing | `apps/workspaces/games-simulation/trtt-world-racing/` | Product workspace | Product folder; deployment status not established here |
| TRTT Video Studio | `apps/workspaces/creator-media/trtt-video-studio/` | Video creation/editing product workspace | Product folder; export/runtime evidence required |
| SaaS MVP workspace | `apps/workspaces/saas-mvp/` | SaaS MVP planning/implementation area | Inspect subfolders and acceptance tests |
| Templates | `templates/` | Reusable project/product templates | Template presence is not a running service |
| Godown resource dashboard | `navigation/godown-resource-usage.html` | Browse the 30 resource candidates in Bangla | Catalogue UI; planning only |
| OS-AI Folder Directory | `governance/navigation/os-ai-directory.html` | Search all recorded OS-AI folders and resource modules | Navigation index only |

**Related first-party repositories already referenced by the 30-resource register:**  
- [Command Center](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-)  
- [Private Vault](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT) — proprietary/private boundary; do not copy private source or data into this catalogue  
- [Publishing Website](https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website)  
- [DR-DK-SAAS-NEW](https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW)

These remain separate repositories and systems of record. This file does not consolidate or copy their code.

## 3A. TRTT-BUSINESS-OS — ERP source suite

The ERP-only suite is registered at [integrations/TRTT-BUSINESS-OS/](../integrations/TRTT-BUSINESS-OS/README.md). It groups seven repositories for the planned 2027 TRTT Voyage Master Website.

- **Six pinned Git submodules:** `erp-pdf-invoice`, `seeder`, `erp-cleaner`, `erp-api`, `employee-switching`, and `erp-utils`.
- **One security-held direct link:** `wp-erp` remains excluded from recursive source retrieval because its pinned source tree contains a tracked `.env`.
- **No runtime integration:** submodule pointers preserve canonical remotes and exact commits; they do not prove compatibility or production readiness.
- **License/safety holds:** `seeder` and `erp-cleaner` have no clear root license declaration; `erp-cleaner` documents destructive activation behavior.
- **Checks:** dependency install, PHP lint, security scan, WordPress integration tests, API tests and runtime tests are **NOT TESTED**. Production readiness is **BLOCKED / NOT VERIFIED**.

Machine-readable pins: [ERP repositories registry](../integrations/TRTT-BUSINESS-OS/repositories.json). Detailed provenance and gate record: [SOURCE-CODE-IMPORT.md](../integrations/TRTT-BUSINESS-OS/SOURCE-CODE-IMPORT.md).

## 4. Godown 30-resource catalogue

The following names and proposed uses are transcribed from the existing [Bangla 30-resource usage map](GODOWN-30-RESOURCE-USAGE-BN.md). All 30 are recorded as **HOLD / NOT_TRANSFERRED** for source-code adoption or runtime execution unless a later, per-resource decision explicitly changes that state.

| # | Repository / resource | Intended capability | Rights / review note |
|---:|---|---|---|
| 1 | [DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) | Governance, registry, task routing and evidence memory | Self-reference; no code transfer |
| 2 | [Command Center](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-) | Owner dashboard, trigger and approval surface | Integration contract required |
| 3 | [Private Vault](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT) | Owner-only memory/backup reference | Proprietary boundary; blocked from source/data copying |
| 4 | [Publishing Website](https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website) | Editorial handoff and publishing destination | Human-approved publishing; integration contract |
| 5 | [DR-DK-SAAS-NEW](https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW) | SaaS, free tools and calculator catalogue | Separate product repository; integration contract |
| 6 | [Premium-blogger-templates](https://github.com/TRTT-VOYAGE/Premium-blogger-templates) | Blogger theme/layout reference | License not established; blocked |
| 7 | [firecrawl](https://github.com/TRTT-VOYAGE/firecrawl) | Public-web extraction and research ingestion | AGPL-3.0 specialist/legal review |
| 8 | [last30days-skill](https://github.com/TRTT-VOYAGE/last30days-skill) | Recent web/social trend research | Adapter and source review |
| 9 | [agent-browser](https://github.com/TRTT-VOYAGE/agent-browser) | Isolated browser automation/testing worker | Sandbox, permissions and security review |
| 10 | [n8n](https://github.com/TRTT-VOYAGE/n8n) | Workflow and webhook automation reference | Fair-code/commercial terms blocker |
| 11 | [openclaw](https://github.com/TRTT-VOYAGE/openclaw) | Tool-using agent runtime reference | Rebase and isolated security review |
| 12 | [superpowers](https://github.com/TRTT-VOYAGE/superpowers) | Planning, TDD, task breakdown and code-review patterns | Process-pattern review |
| 13 | [plugins](https://github.com/TRTT-VOYAGE/plugins) | Plugin/extension schema reference | License not verified; blocked |
| 14 | [diagram-design](https://github.com/TRTT-VOYAGE/diagram-design) | Architecture and workflow diagram patterns | Adapter/reference review |
| 15 | [stitch-skills](https://github.com/TRTT-VOYAGE/stitch-skills) | UI design and design-to-code skill reference | Duplicate/source reference; do not duplicate-copy |
| 16 | [opensre](https://github.com/TRTT-VOYAGE/opensre) | CI/CD reliability and incident diagnosis | SRE/security review |
| 17 | [nginx](https://github.com/TRTT-VOYAGE/nginx) | Reverse proxy, TLS and server configuration reference | Configuration reference only |
| 18 | [security-audit-skill](https://github.com/TRTT-VOYAGE/security-audit-skill) | Code security audit and machine-readable findings | Duplicate/source reference; HOLD |
| 19 | [CLI-Anything](https://github.com/TRTT-VOYAGE/CLI-Anything) | Agent-callable CLI interface patterns | Sandboxed adapter review |
| 20 | [openvino](https://github.com/TRTT-VOYAGE/openvino) | Optional isolated AI inference/optimization | Hardware/model benchmark required |
| 21 | [autoclip](https://github.com/TRTT-VOYAGE/autoclip) | Long-video short clips and subtitle drafts | Optional media worker review |
| 22 | [t3code](https://github.com/TRTT-VOYAGE/t3code) | Phone/desktop coding-agent workspace reference | Rebase/reference review |
| 23 | [claude-mem](https://github.com/TRTT-VOYAGE/claude-mem) | Agent session context/memory patterns | Privacy and retention review |
| 24 | [plannotator](https://github.com/TRTT-VOYAGE/plannotator) | Plan/code annotation and Owner approval UI | Approval adapter review |
| 25 | [DeepTutor](https://github.com/TRTT-VOYAGE/DeepTutor) | Knowledge retrieval and guided learning | Knowledge adapter review |
| 26 | [impeccable](https://github.com/TRTT-VOYAGE/impeccable) | UI polish, critique and accessibility guidance | Guideline reference |
| 27 | [gatherpress](https://github.com/TRTT-VOYAGE/gatherpress) | Event/community CMS reference | GPL-2.0 compatibility review |
| 28 | [minimind](https://github.com/TRTT-VOYAGE/minimind) | Small language-model training/research | Research only; not production |
| 29 | [OpenMausBot](https://github.com/TRTT-VOYAGE/OpenMausBot) | Sandboxed bot/VM agent research | Attribution and security review |
| 30 | [instagram-agent-skill](https://github.com/TRTT-VOYAGE/instagram-agent-skill) | Instagram research, caption and Reels preparation | Source reference; posting disabled |

Machine-readable records and exact source pins:
- [Module layout and decision register](../registry/godown-resource-module-catalog.json)
- [Capability registry](../registry/godown-resource-capabilities.json)
- [Source-SHA-pinned usage map](../registry/godown-resource-usage-map.json)
- [30-resource promotion plan](../registry/godown-30-resource-promotion-plan.json)
- [Bangla usage guide](GODOWN-30-RESOURCE-USAGE-BN.md)

## 5. Separate payment adapter candidate

### bKash PHP client — preserved reference snapshot

- Source fork: [TRTT-VOYAGE/bkash](https://github.com/TRTT-VOYAGE/bkash)
- Upstream: [Shipu/bkash](https://github.com/Shipu/bkash)
- OS-AI snapshot path: `integrations/payment-adapters/bkash-upstream-snapshot/`
- Candidate review: [BKASH-PHP-CLIENT-2026-12-11.md](godown-candidate-reviews/BKASH-PHP-CLIENT-2026-12-11.md)
- State: **IN REVIEW / HOLD**; unmodified inspection snapshot only; payment runtime disabled.
- Provenance/licensing: preserve upstream MIT license and Shipu Ahamed attribution.
- Important: do not claim current API compatibility, production readiness, payment processing, partnership or revenue. PHP/Composer/security/payment tests and official API validation remain unverified in the candidate review.

This bKash candidate is separate from the 30-resource register and must not silently change its count.

## 6. Tooling, automation and workflow inventory

| Tool / workflow surface | Location | Role | Truth boundary |
|---|---|---|---|
| Godown task router | `operations/scripts/godown_resource_router.py` | Ranks resource references for a task | Planning-only; never executes a candidate |
| Router tests | `operations/tests/test_godown_resource_router.py` | Tests routing logic | Test result must be read from CI/test run |
| Repository registry | `registry/repositories.json` | Repository identity and policy inventory | Inventory records do not grant permissions |
| Provenance registry | `registry/repository-provenance.json` | Source and origin tracking | Keep source and fork status explicit |
| Godown capability registry | `governance/registry/godown-resource-capabilities.json` | Capability metadata for 30 candidates | All candidates default HOLD |
| Godown usage map | `governance/registry/godown-resource-usage-map.json` | Source pins, use descriptions and rights state | Reference routing only |
| OS-AI folder directory | `governance/navigation/os-ai-directory.json` + `governance/navigation/os-ai-directory.html` | Folder discovery UI | Navigation only |
| Resource usage dashboard | `navigation/godown-resource-usage.html` | Bangla resource browser | Catalogue only |
| Manual live-runtime smoke workflow | `.github/workflows/live-runtime-smoke-test.yml` | Explicit smoke-test workflow | Workflow file is not proof of a successful live test |
| GitHub Actions | `.github/workflows/` | CI and governance checks | Check each commit's actual run result |

## 7. Intake, rights and promotion rules

1. Preserve original source URL, author/maintainer, fork/upstream relationship, source branch and exact source commit.
2. Keep upstream license, copyright and NOTICE files intact. Missing or unclear license means **BLOCKED — LICENSE REVIEW**.
3. Record dependency/SBOM, security, secrets, privacy, maintenance and duplicate review separately.
4. Keep third-party snapshots isolated and unmodified. Put TRTT-owned adapters and fixes in separate paths/repositories.
5. A catalogue entry, README, workflow or passing documentation check does not authorize code execution, installation, deployment, publication or payment processing.
6. Require explicit Owner approval for each source-code transfer or runtime enablement. Owner approval for preserving a reference snapshot is not blanket approval for production use.
7. Keep credentials out of Git, catalogues, issue comments and chat. Use approved secret stores and authorized sandbox accounts only.
8. Use a feature branch and pull request. Never overwrite or delete the original source or an existing OS-AI module as part of intake.

## 8. Status vocabulary

- **PASS** — the named check ran and passed.
- **FAIL** — the named check ran and failed.
- **NOT TESTED** — no test was run.
- **NOT VERIFIED** — evidence is insufficient.
- **HOLD** — do not transfer, execute or enable.
- **BLOCKED** — a required rights, security, dependency, privacy or Owner gate is unmet.
- **LIVE** — use only when the actual deployed service and its health/functional behavior have been verified.

## 9. Maintenance protocol

Update this file whenever a SaaS, tool, module, integration, workflow or product is added, removed, renamed or changes status. Update the linked machine-readable registry in the same PR when the underlying inventory changes. Never infer a live status from a folder name or README badge.

**Canonical intent:** Godown is the preserved idea/source warehouse; OS-AI is the governed control plane; product repositories remain independent implementation and release homes.

**BROTHERHOOD • VISION • INNOVATION • TRUTH**  
**RISE FROM ASHES | Founder**
