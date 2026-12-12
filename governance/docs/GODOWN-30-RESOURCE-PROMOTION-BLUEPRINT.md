# DR-DK SOVEREIGN AI OS — Godown 30-Resource Promotion Blueprint 👑💎

**Status:** BLUEPRINT ONLY — NOT APPROVED, NOT TRANSFERRED  
**Owner:** Abu Taher  
**Destination:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`  
**Source:** `TRTT-VOYAGE/DK-IDEAS-GODOWN`  
**Source main snapshot:** `2fbab54d1c32673c68c2014b641aac180011d508`  
**Registry blob:** `207483dcb1773c83c6c5b7d688c36083834d373b`  
**Audit blob:** `93f13101e45e780851d5b6a4bb6b0932673c3054`

## 1. Objective

Prepare a governed route for all 30 registered Godown candidates to be assessed and, where lawful, safe, useful and explicitly approved, promoted as capabilities, integration contracts, reference specifications or isolated adapters into the DR-DK OS-AI ecosystem.

**“Promote all 30” means process all 30 through the same review and decision pipeline. It does not mean copy or execute all 30 repositories.** Each source repository remains independent and unchanged. Whole-repository mirroring, bulk vendoring and automatic execution are prohibited by default.

## 2. Current evidence baseline

The source registry records 30 repositories: 5 first-party and 25 forks. The Phase 2 audit records 18 forks behind upstream (14,007 commits combined), 7 identical to upstream, 2 missing root LICENSE files, and 3 exact duplicate module paths already present in Godown. Dependency and security reviews are NOT TESTED; README content review is incomplete. All 30 remain HOLD, with zero approvals and zero transfers.

The audit is a metadata/root-file/tree review, not a legal opinion, full source review, dependency audit or vulnerability scan.

## 3. Promotion rules

1. Pin each source repository's exact commit SHA immediately before review; the old inventory does not contain a per-candidate commit pin.
2. Review the complete license text, NOTICE, copyright headers, bundled assets, submodules, model/data terms and per-file provenance.
3. Review fork divergence and local-only commits. Do not silently update, rebase or modify the source fork.
4. Parse all dependency manifests/lockfiles and run suitable supply-chain and vulnerability checks in an isolated environment.
5. Review secrets, permissions, network egress, shell/process execution, browser access, data retention and tenant isolation.
6. Deduplicate against Godown and OS-AI before proposing a destination.
7. Prefer a small OS-AI-native adapter or interface contract over copying upstream source.
8. Require explicit Owner approval per resource and per proposed transfer scope.
9. Keep source history, attribution, NOTICE and license obligations intact.
10. No publishing, deployment, external API credentials, production settings or secret changes are authorized by this blueprint.

## 4. All 30 candidate routes

| # | Candidate | Class | Priority | Proposed treatment | Rights / review state | Decision |
|---:|---|---|---|---|---|---|
| 01 | [DR-DK-SOVEREIGN-AI-OS]( https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS ) | first_party | P0 | SELF_REFERENCE_NO_TRANSFER | PARTIAL_METADATA_ONLY | HOLD |
| 02 | [TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-]( https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6- ) | first_party | P1 | INTEGRATION_CONTRACT | PARTIAL_METADATA_ONLY | HOLD |
| 03 | [TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT]( https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT ) | first_party | P3 | REFERENCE_ONLY_BLOCKED | BLOCKED_PROPRIETARY | HOLD |
| 04 | [TRTT-Voyage-Publishing-Website]( https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website ) | first_party | P1 | INTEGRATION_CONTRACT | PARTIAL_METADATA_ONLY | HOLD |
| 05 | [DR-DK-SAAS-NEW]( https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW ) | first_party | P1 | INTEGRATION_CONTRACT | PARTIAL_METADATA_ONLY | HOLD |
| 06 | [Premium-blogger-templates]( https://github.com/TRTT-VOYAGE/Premium-blogger-templates ) | fork | P3 | REFERENCE_ONLY_BLOCKED | BLOCKED_MISSING_LICENSE | HOLD |
| 07 | [firecrawl]( https://github.com/TRTT-VOYAGE/firecrawl ) | fork | P2 | ISOLATED_SERVICE_AFTER_LEGAL_REVIEW | SPECIALIST_REVIEW_REQUIRED | HOLD |
| 08 | [last30days-skill]( https://github.com/TRTT-VOYAGE/last30days-skill ) | fork | P1 | ADAPTER_AFTER_APPROVAL | PARTIAL_METADATA_ONLY | HOLD |
| 09 | [agent-browser]( https://github.com/TRTT-VOYAGE/agent-browser ) | fork | P1 | ISOLATED_WORKER_AFTER_APPROVAL | PARTIAL_METADATA_ONLY | HOLD |
| 10 | [n8n]( https://github.com/TRTT-VOYAGE/n8n ) | fork | P3 | REFERENCE_ONLY_BLOCKED | BLOCKED_COMMERCIAL_TERMS | HOLD |
| 11 | [openclaw]( https://github.com/TRTT-VOYAGE/openclaw ) | fork | P2 | ISOLATED_RUNTIME_AFTER_REBASE | PARTIAL_METADATA_ONLY | HOLD |
| 12 | [superpowers]( https://github.com/TRTT-VOYAGE/superpowers ) | fork | P1 | PROCESS_PATTERN_AFTER_APPROVAL | PARTIAL_METADATA_ONLY | HOLD |
| 13 | [plugins]( https://github.com/TRTT-VOYAGE/plugins ) | fork | P3 | REFERENCE_ONLY_BLOCKED | BLOCKED_MISSING_LICENSE | HOLD |
| 14 | [diagram-design]( https://github.com/TRTT-VOYAGE/diagram-design ) | fork | P2 | ADAPTER_AFTER_APPROVAL | PARTIAL_METADATA_ONLY | HOLD |
| 15 | [stitch-skills]( https://github.com/TRTT-VOYAGE/stitch-skills ) | fork | P2 | NO_DUPLICATE_REFERENCE | PARTIAL_METADATA_ONLY | HOLD |
| 16 | [opensre]( https://github.com/TRTT-VOYAGE/opensre ) | fork | P2 | REFERENCE_ONLY_AFTER_REVIEW | PARTIAL_METADATA_ONLY | HOLD |
| 17 | [nginx]( https://github.com/TRTT-VOYAGE/nginx ) | fork | P2 | CONFIG_REFERENCE_ONLY | PARTIAL_METADATA_ONLY | HOLD |
| 18 | [security-audit-skill]( https://github.com/TRTT-VOYAGE/security-audit-skill ) | fork | P1 | NO_DUPLICATE_REFERENCE | PARTIAL_METADATA_ONLY | HOLD |
| 19 | [CLI-Anything]( https://github.com/TRTT-VOYAGE/CLI-Anything ) | fork | P2 | SANDBOXED_ADAPTER_AFTER_REVIEW | PARTIAL_METADATA_ONLY | HOLD |
| 20 | [openvino]( https://github.com/TRTT-VOYAGE/openvino ) | fork | P3 | OPTIONAL_ISOLATED_RUNTIME | PARTIAL_METADATA_ONLY | HOLD |
| 21 | [autoclip]( https://github.com/TRTT-VOYAGE/autoclip ) | fork | P2 | OPTIONAL_MEDIA_WORKER | PARTIAL_METADATA_ONLY | HOLD |
| 22 | [t3code]( https://github.com/TRTT-VOYAGE/t3code ) | fork | P3 | REFERENCE_ONLY_AFTER_REBASE | PARTIAL_METADATA_ONLY | HOLD |
| 23 | [claude-mem]( https://github.com/TRTT-VOYAGE/claude-mem ) | fork | P2 | MEMORY_ADAPTER_AFTER_PRIVACY_REVIEW | PARTIAL_METADATA_ONLY | HOLD |
| 24 | [plannotator]( https://github.com/TRTT-VOYAGE/plannotator ) | fork | P1 | APPROVAL_UI_ADAPTER | PARTIAL_METADATA_ONLY | HOLD |
| 25 | [DeepTutor]( https://github.com/TRTT-VOYAGE/DeepTutor ) | fork | P2 | KNOWLEDGE_ADAPTER_AFTER_REVIEW | PARTIAL_METADATA_ONLY | HOLD |
| 26 | [impeccable]( https://github.com/TRTT-VOYAGE/impeccable ) | fork | P2 | DESIGN_GUIDELINE_REFERENCE | PARTIAL_METADATA_ONLY | HOLD |
| 27 | [gatherpress]( https://github.com/TRTT-VOYAGE/gatherpress ) | fork | P3 | REFERENCE_ONLY_BLOCKED | SPECIALIST_REVIEW_REQUIRED | HOLD |
| 28 | [minimind]( https://github.com/TRTT-VOYAGE/minimind ) | fork | P3 | RESEARCH_REFERENCE_ONLY | PARTIAL_METADATA_ONLY | HOLD |
| 29 | [OpenMausBot]( https://github.com/TRTT-VOYAGE/OpenMausBot ) | fork | P2 | BOT_ADAPTER_AFTER_ATTRIBUTION_REVIEW | PARTIAL_METADATA_ONLY | HOLD |
| 30 | [instagram-agent-skill]( https://github.com/TRTT-VOYAGE/instagram-agent-skill ) | fork | P3 | NO_DUPLICATE_REFERENCE | PARTIAL_METADATA_ONLY | HOLD |

Priority is a proposed review order, not a reuse approval or product quality rating. Rights states are triage findings from the existing audit and must be rechecked against pinned current source commits.

## 5. High-risk and duplicate stop conditions

- `TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT`: explicit proprietary notice; no source/data reuse without separate written authorization.
- `Premium-blogger-templates` and `plugins`: root LICENSE missing; blocked until upstream and asset rights are established.
- `firecrawl`: AGPL-3.0; separate network-service and distribution analysis required.
- `n8n`: Sustainable Use and Enterprise/.ee terms; commercial SaaS use blocked pending specialist review.
- `gatherpress`: GPL-2.0; plugin/linking/distribution model requires specialist review.
- `stitch-skills`, `security-audit-skill`, `instagram-agent-skill`: exact Godown module duplicates; no second import.
- `openclaw` (4,084 commits behind), `t3code` (2,671), `plannotator` (2,449), `OpenMausBot` (2,067): high-drift candidates requiring full upstream delta and provenance review.
- `OpenMausBot`: NOTICE includes adapted T3 Code and other third-party components; attribution review mandatory.
- `claude-mem`: memory/privacy review required before any user-data integration.
- `agent-browser` and `CLI-Anything`: isolated execution only; no unrestricted browser, shell or filesystem authority.
- `openvino` and `minimind`: model/runtime/weights/dataset rights and resource needs are separate from repository license.

## 6. Three execution batches

### Batch 1 — Core OS and automation (01–10)
Identity/control, Command Center, Private Vault, Publishing, SaaS, Blogger theme references, Firecrawl, research skill, browser worker and n8n. First-party items are integrated through contracts; blocked rights items remain references only.

### Batch 2 — Engineering and infrastructure (11–20)
OpenClaw, Superpowers, plugin catalogue, diagram design, Stitch Skills, OpenSRE, NGINX, security audit skill, CLI-Anything and OpenVINO. Prioritize stale-fork review, duplicate avoidance and executable-tool isolation.

### Batch 3 — Media, memory and specialist capabilities (21–30)
AutoClip, T3Code, Claude-Mem, Plannotator, DeepTutor, Impeccable, GatherPress, MiniMind, OpenMausBot and Instagram Agent Skill. Prioritize data/model rights, privacy, NOTICE attribution and external-action controls.

A batch is not cleared as a whole. Each candidate must independently pass every gate.

## 7. Standard per-resource gate

| Gate | Required evidence | Failure outcome |
|---|---|---|
| Identity/source pin | Repository ID, owner, URL, branch, exact commit SHA, tree hash | HOLD |
| License/NOTICE | Full license text, copyright, NOTICE, asset/model/data rights | BLOCKED or HOLD |
| Provenance | Fork parent, upstream delta, local commits, submodules, generated/vendor files | HOLD |
| Dependencies | Manifests, lockfiles, SBOM, known vulnerability review | HOLD |
| Security/privacy | Static review, isolated tests, permissions, secrets, egress, data lifecycle | HOLD |
| Duplicate/destination | Godown/OS-AI duplicate search, interface owner, destination path | HOLD |
| Owner approval | Explicit per-resource scope and allowed actions | HOLD |
| Transfer verification | PR, checks, diff, source attribution, read-back and rollback | NOT_TRANSFERRED until verified |

## 8. Proposed OS-AI architecture

- `registry/godown-30-resource-promotion-plan.json`: canonical candidate ledger and proposed routes.
- `docs/godown-candidate-reviews/<candidate>.md`: one evidence dossier per candidate.
- `integrations/<capability>/`: OS-AI-native, least-privilege adapters only after approval.
- `tests/godown-promotion/`: policy, provenance, permission and contract tests.
- `Diamond King/memory/trtt_memory_log.md`: append-only decisions and evidence.
- Each actual implementation is delivered as a separate feature-branch PR. This blueprint does not create implementation payloads.

## 9. Promotion acceptance criteria

A candidate may move from HOLD only when its source commit is pinned; license and provenance are resolved; dependency and security reviews are PASS; destination and duplicate checks are PASS; owner approval names the exact scope; CI validates the payload; and the resulting PR is read back and reviewed.

A merged PR does not imply production release. Production publishing/deployment remains a separate explicit authorization.

## 10. Current state

- Candidates catalogued in this blueprint: **30/30**.
- Approved for reuse: **0/30**.
- Transferred to OS-AI: **0/30**.
- Security reviewed: **0/30**.
- Dependency reviewed: **0/30**.
- Code copying and automatic transfer: **disabled**.
- PR creation: **deferred until Owner requests it**.

**Owner handoff:** Review this blueprint branch. When instructed, prepare a PR from this branch; do not open it before that instruction.
