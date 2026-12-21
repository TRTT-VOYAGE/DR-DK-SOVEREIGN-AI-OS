# Spider Web Control Plane — Owner-Approved Scope

**Human Owner:** ABU TAHER  
**Assistant:** DIAMOND KING ASSISTANT  
**Snapshot:** 2026-12-21  
**Registry source:** [15-repository scope manifest](./pilot-manifest.json)  
**Operating principle:** Human Leads. AI Assists. GitHub Proves.

## Current scope

The Owner-approved Spider Web review scope contains exactly the 15 public repositories listed in `pilot-manifest.json`. The unresolved repository slug was explicitly excluded by the Owner and was not replaced.

| Layer | Repositories | Purpose |
|---|---:|---|
| Core hubs | 5 | LOOP BOSS, governance, CRM, discovery, publishing |
| Engines | 5 | Agent, graph, GitHub insights, framework, project directory |
| Domain repositories | 3 | Zero-trust guardian, memory vault, utility hub |
| Supporting platforms | 2 | Workflow engine, AI team platform |
| **Total in this scope** | **15** | **Owner-approved public scope** |

## Evidence status

| Check | Result | Meaning |
|---|---|---|
| Repository identity / public metadata | **15/15 READ_OK** | Exact full name, repository ID, public visibility, main branch and archived flag read from GitHub |
| Root directory metadata | **15/15 READ_OK** | Root contents listing retrieved |
| README retrieval | **15/15 READ_OK** | README content retrieved for review |
| README reference graph | **84 references / 28 directed pairs** | Exact README line and source blob SHA evidence; portfolio links only |
| Runtime / website health | **NOT TESTED** | No live application probe performed |
| Deployment health | **NOT TESTED** | No deployment validation performed |
| Technical dependency edges | **NOT VERIFIED** | No source-level dependency graph is asserted |
| API integrations | **NOT VERIFIED** | Requires code/configuration evidence |
| Tests | **NOT RUN** | No tests or workflows were dispatched |
| Private repositories | **EXCLUDED** | No private identities or metadata are disclosed |

## Architecture layers

### Core hubs
- [LOOP BOSS Core](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE)
- [TheRules](https://github.com/TRTT-VOYAGE/TheRules)
- [CRM](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CRM)
- [Discovery / Spider Web](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY)
- [Publishing Website](https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website)

### Engines
- [Agent Engine](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-AGENT-ENGINE)
- [Graph Engine](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-GRAPH-ENGINE)
- [GitHub Insights](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-GITHUB-INSIGHTS)
- [Framework](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-FRAMEWORK)
- [Project Directory](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-PROJECT-DIRECTORY)

### Domain repositories
- [Zero-Trust Secret Backup Guardian](https://github.com/TRTT-VOYAGE/Zero-Trust-Secret-Backup-Guardian)
- [Personal AI Governance Memory Vault](https://github.com/TRTT-VOYAGE/Personal-AI-Governance-Memory-Vault)
- [Private Algorithm-Free Utility Hub](https://github.com/TRTT-VOYAGE/Private-Algorithm-Free-Utility-Hub)

### Supporting platforms
- [Workflow Engine](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-WORKFLOW-ENGINE)
- [AI Team Platform](https://github.com/TRTT-VOYAGE/TRTT-AI-TEAM-PLATFORM)

## Relationship and graph policy

A repository's inclusion in this scope, a README link, shared ownership, or a common brand is **not** proof of a technical dependency.

The graph may display:
- `scope_member`: verified membership in this Owner-approved inventory;
- `portfolio_listing`: a public directory or navigation link, if the link itself is verified;
- `api_integration`: only with source/configuration evidence identifying the endpoint and caller;
- `technical_dependency`: only with source/configuration evidence identifying the dependency;
- `runtime_integration`: only after an authorized runtime validation.

The current README scan records 84 portfolio-reference evidence lines across 28 directed repository pairs. No technical dependency, API integration, or runtime edge is certified by those links.

## Safety and change boundary

- Read-only repository inventory and documentation reconciliation only.
- No workflow dispatch, tests, crawler live-run, deployment, secrets operation, merge, or branch deletion.
- Mother PR #616 remains separate and must remain open/unmerged per Owner instruction.
- No Child PR is opened by this work session.
- Owner review and merge remain mandatory.

**Current result:** the 15-repository inventory is reconciled and its README reference graph is recorded. Runtime, API and source-level technical integration readiness remain explicitly unverified.
