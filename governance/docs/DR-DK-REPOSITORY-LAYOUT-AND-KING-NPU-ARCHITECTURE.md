# DR-DK Repository Layout & KING-NPU Architecture Contract

**Document ID:** `DRDK-ARCH-LAYOUT-001`  
**Owner / System Builder:** ABU TAHER — TRTT-VOYAGE  
**AI Engineering Partner:** DIAMOND KING  
**Canonical repository:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`  
**Status:** DOCUMENTED TARGET LAYOUT · RUNTIME CAPABILITIES MUST BE VERIFIED

> **HUMAN LEADS. AI ASSISTS. GITHUB PROVES.**

## 1. Purpose

This document is the placement contract for the DR-DK SOVEREIGN AI OS repository. It explains where code, applications, integrations, governance records, shared resources and operational evidence belong. It extends the existing six-domain layout; it does not replace it or create a competing folder hierarchy.

The machine-readable companion is [repository-layout.manifest.json](../config/repository-layout.manifest.json), validated by [repository-layout.schema.json](../schemas/repository-layout.schema.json). The original folder map is [dr-dk-repository-layout.svg](../../assets/diagrams/dr-dk-repository-layout.svg).

## 2. Authority and source-of-truth rules

1. **ABU TAHER is the human Owner and final decision-maker.**
2. **DIAMOND KING is the AI Engineering Partner.** It may inspect, plan, implement within explicit authorization, test and prepare PRs.
3. The Owner reviews and merges. AI must not self-approve, merge, write directly to `main`, force-push or delete branches.
4. [TheRules](https://github.com/TRTT-VOYAGE/TheRules) is the canonical constitution. This document is the DR-DK repository placement contract.
5. Every product repository remains the source of truth for its own product code, customer data, runtime and deployment.
6. A folder, README, diagram, registry edge or workflow definition is not proof of a running integration or live service.
7. Preserve existing source history, licences, provenance and consumer-required paths. Move existing files only through a separately scoped, tested migration.

## 3. Canonical repository map

The six operating domains are the stable top-level engineering structure:

```text
DR-DK-SOVEREIGN-AI-OS/
├── .github/                 # GitHub governance, templates and workflows
├── docs/                    # Site-facing / MkDocs documentation surface
├── assets/                  # Original repository-owned brand and diagrams
│   ├── brand/
│   └── diagrams/
├── apps/                    # First-party application workspaces
│   └── workspaces/
│       ├── core-os/
│       ├── developer-tools/
│       ├── creator-media/
│       ├── travel-commerce/
│       ├── games-simulation/
│       └── saas-mvp/
├── engine/                  # Shared runtime, brain, compute and control plane
│   ├── agent-bridge/
│   ├── brain/
│   ├── compute/
│   ├── control-plane/
│   ├── core/
│   ├── modules/
│   ├── src/
│   ├── supabase/
│   ├── tools/
│   └── types/
├── integrations/            # External providers and provenance boundaries
│   ├── TRTT-BUSINESS-OS/
│   ├── godown-resource-modules/
│   ├── payment-adapters/
│   └── third-party/
├── resources/               # Shared non-runtime material
│   ├── assets/
│   ├── brand/
│   ├── content/
│   ├── diamond-king/
│   ├── editorial/
│   ├── examples/
│   ├── templates/
│   └── wiki/
├── governance/              # Rules, contracts, schemas and registries
│   ├── config/
│   ├── contracts/
│   ├── docs/
│   ├── inventory/
│   ├── navigation/
│   ├── platform/
│   ├── proposals/
│   ├── registry/
│   ├── repository-docs/
│   └── schemas/
└── operations/              # Execution records, probes and quality evidence
    ├── archive/
    ├── benchmarks/
    ├── kings-trigger-probes/
    ├── memory/
    ├── migrations/
    ├── scripts/
    └── tests/
```

This tree is a placement map, not an instruction to create empty directories or move every existing file. The exact current inventory is represented by the Git tree; this contract defines the intended responsibilities.

## 4. Placement rules

| Location | Put here | Keep out |
|---|---|---|
| `.github/` | GitHub Actions, CODEOWNERS, Dependabot and contribution/security templates | Product runtime or private credentials |
| `docs/` | Public site / MkDocs pages and onboarding | Canonical policy copies that belong in `governance/docs/` |
| `assets/` | Original diagrams, SVG identity artwork and repository-level visuals | Application logic and unlicensed third-party images |
| `apps/workspaces/<domain>/<app>/` | Product UI, app-local tests, migrations and app-specific docs | Shared engine services and unrelated provider credentials |
| `engine/` | Reusable runtime, agent bridge, brain components, compute, core, control plane, tools and types | Product-only UI or unreviewed upstream snapshots |
| `integrations/` | Provider adapters, payment adapters, approved resource bridges and third-party boundaries | Unattributed copied source or secrets |
| `resources/` | Shared brand, media, content, templates, examples and curated knowledge | Executable runtime services |
| `governance/` | Canonical policies, machine-readable contracts, schemas, inventories, registries and navigation | Customer records, secret values or private Vault source |
| `operations/` | Append-only operational memory, test suites, probes, benchmarks, scripts, migrations and archives | Credentials, unredacted private data or disposable scratch files |

### Root-level exceptions

Keep root files only when GitHub, a deployment platform, build tool or existing consumer requires the exact path, or when they are established repository entrypoints. Examples in the current repository include `index.html`, `app.js`, `app.jsx`, `styles.css`, Python entrypoints and root-level Wrangler configuration.

Do not relocate root files as part of this documentation change. A future root cleanup must first search all consumers, update references in one migration, run relevant tests and verify deployment configuration. Root placement is an explicit compatibility exception, not permission to add arbitrary new root files.

### Documentation hierarchy

- `README.md`: short repository front door and links to canonical references.
- `governance/docs/`: canonical policy, architecture, operating contracts and decision records.
- `governance/config/`: machine-readable policy and configuration instances.
- `governance/schemas/`: schemas for machine-readable contracts.
- `docs/`: site-facing documentation and onboarding pages.
- `operations/memory/`: dated, append-only execution evidence; never a substitute for policy.

## 5. KING-NPU / GUP / Spider Web operating model

These names describe responsibilities. They do not assert dedicated hardware or an already-running distributed runtime.

| Concept | Responsibility | Evidence boundary |
|---|---|---|
| **GUP** | Proposed scheduler / Master Controller coordination layer | A specification is not a running scheduler |
| **Spider Web** | Repository and work-item registry graph with explicit, evidence-backed edges | A graph link is not a runtime dependency |
| **GPU Style** | Parallel-work design principle: bounded batches, concurrency and result collection | No physical GPU or acceleration claim |
| **KING-NPU** | Fast evidence triage, pattern checks, contradiction detection and next-check recommendations | Conceptual reasoning role; no dedicated NPU hardware claim and no Owner approval power |
| **GitHub Actions** | Executes configured jobs and records workflow evidence | A workflow file or dispatch acceptance is not successful execution |
| **Owner Gate** | Human review, approval and merge decision | AI and automation cannot bypass it |

## 6. Private Vault and public repository boundary

The Private Vault is a separate private system boundary. Its source code, internal memory, credentials, private configuration and private repository inventory must remain private.

- This public repository may contain only public-safe architecture, contracts, schemas and non-sensitive evidence.
- Never copy, mirror, vendor, publish or log Private Vault source or secrets here.
- The public `engine/brain/` directory is not a mirror of the Private Vault. Only independently approved public-safe code belongs in this repository.
- Do not publish private repository names, IDs, metadata or counts in public inventory artifacts unless the Owner explicitly approves that disclosure.
- Secret names may be documented when operationally necessary; secret values never belong in Git, PR bodies, logs or generated reports.

## 7. Planned public-fleet automation boundary

The Owner's current planning target is **87 public repositories**. This is a target supplied for planning, not a freshly reconciled inventory or proof that 87 repositories are enrolled, eligible or live. Re-discover and verify every target from GitHub immediately before execution.

The intended future control flow is:

`PRIVATE VAULT MASTER WORKFLOW → PUBLIC-ONLY ALLOWLIST → READ-ONLY AUDIT → SAFE PATCH PROPOSAL → ONE CHILD PR PER ELIGIBLE REPOSITORY → OWNER REVIEW / MERGE → LIVE VERIFICATION`

Mandatory design constraints:

1. The future Master PR and controller workflow update belong in the Private Vault only. This public documentation PR does not implement that workflow.
2. Keep the Vault's source and private operational state out of this public repository.
3. Use a GitHub App installed only on the Owner-selected public targets, with least-privilege permissions. Do not rely on a repository-scoped `GITHUB_TOKEN` to write across unrelated repositories.
4. Use an explicit public-repository allowlist and verify `private=false`, owner identity, repository ID, archive/fork state and default branch before every write.
5. The first run is a read-only Dry Audit. No child PR is created until the Owner separately authorizes activation.
6. Create at most one open automation Child PR per eligible repository and task identity. Detect existing equivalent PRs before creating another.
7. Never write directly to a target default branch. Each child change is a reviewable PR; the Owner merges it.
8. Do not overwrite existing workflows, deployment configuration, application code or repository-specific build systems with a generic template.
9. Respect API limits, Actions minutes, bounded concurrency, per-job timeouts, retry limits and cancellation. Record the actual run usage.
10. The automation must stop on private visibility, ambiguous identity, insufficient permission, unexpected paths, conflicting PRs or failed validation.

The schedule is an Owner planning target, not a technical success criterion. Time is not used to lower security or evidence requirements.

## 8. 100% readiness and Live verification

**100% is the target, not a pre-filled status.** Assess each repository against its own purpose and supported runtime:

- identity, ownership, visibility and default branch verified;
- README, purpose, architecture and support boundaries accurate;
- relevant build, tests, static checks and security checks pass on the exact proposed commit;
- dependencies, licences, provenance and integration contracts reviewed;
- supported production endpoint or executable capability is reachable and behaves as specified;
- real output or deployed content is read back and matched to the intended change;
- monitoring, failure handling and rollback/repair path are documented where applicable;
- no unresolved critical blocker remains.

Use precise states: `LIVE_VERIFIED`, `BUILD_PASS`, `PAGES_CONFIGURED`, `LIVE_CHECK_FAILED`, `NOT_CONFIGURED`, `BLOCKED`, `OWNER_REVIEW_REQUIRED`, and `NOT_TESTED`.

A repository that is a library, archive, schema collection or source-only project must be verified against its actual purpose; do not invent a website or mark it live merely to reach a percentage. A passing build is not proof of deployment. A successful HTTP response alone is not proof that the intended feature works.

## 9. Change lifecycle

`OWNER BRIEF → REPOSITORY IDENTITY → POLICY CHECK → INSPECT → PLACEMENT PLAN → FEATURE BRANCH → IMPLEMENT → TEST → DIFF REVIEW → READ-BACK → ONE FOCUSED PR → OWNER REVIEW / MERGE → POST-MERGE VERIFY`

For any future structural migration, include a path-by-path move map, consumer search, provenance review, test plan, rollback plan and exact before/after tree. Do not perform a broad reorganization in the same PR as runtime feature work.

## 10. Current status of this contract

| Item | Status |
|---|---|
| Existing six-domain repository layout | VERIFIED FROM PUBLIC DEFAULT-BRANCH TREE |
| Placement contract and directory map | PROPOSED IN THIS PR |
| Machine-readable layout manifest and schema | PROPOSED IN THIS PR |
| Original SVG folder map | PROPOSED IN THIS PR |
| Private Vault source inspected or modified | NOT ACCESSED / NOT MODIFIED |
| 87-repository inventory reconciled | NOT TESTED |
| Cross-repository Child PR automation | NOT IMPLEMENTED BY THIS PR |
| Fleet-wide 100% Live status | NOT VERIFIED |
| Owner review and merge | WAITING FOR OWNER |

---

**ABU TAHER — OWNER / SYSTEM BUILDER**  
**DIAMOND KING — AI ENGINEERING PARTNER**  
**TRUTH FIRST. EVIDENCE WINS. OWNER MERGES.**
