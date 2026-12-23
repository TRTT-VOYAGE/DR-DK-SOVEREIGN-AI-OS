# Architecture — Part 01

Own the LOOP BOSS component map, six-hub topology, responsibility charter, five supporting engineering engines, four supporting domain/portfolio repository slots, source-of-truth boundaries and decision records.

## Master blueprint
- [15-slot master blueprint](./MASTER-BLUEPRINT-100-PERCENT.md)
- [Machine-readable 15-slot registry](./master-blueprint-registry.json)
- [Blueprint readiness matrix](./blueprint-readiness-matrix.md)
- [Owner decision register](./owner-decision-register.md)
- [Dependency and hand-off matrix](./dependency-handoff-matrix.json)

## Diamond King — 15-repository work-team topology
- [15-repository team reorganization](./DIAMOND-KING-15-REPOSITORY-TEAM-TOPOLOGY.md)
- [Machine-readable team topology](./diamond-king-15-repository-team.json)

The 15-repository engineering work-team scope is distinct from the six-hub product responsibility charter. It uses five parallel work lanes with serialized governance and merge gates. This is a scheduling design, not proof of running GPU workers or cross-repository runtime integration.

## Six operating hubs
| Hub | Canonical repository | Responsibility |
|---|---|---|
| Factory / LOOP BOSS | `TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE` | Orchestration, routing, authorization and evidence |
| Governance | `TRTT-VOYAGE/TheRules` | Owner authority, policy and authorization |
| CRM Product | `TRTT-VOYAGE/TRTT-LOOP-BOSS-CRM` | CRM product logic and workflows |
| Discovery | `TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY` | Public discovery, catalogue and provenance-labelled evidence |
| Publishing | `TRTT-VOYAGE/TRTT-Voyage-Publishing-Website` | Editorial and publishing product |
| Presentation | `TRTT-VOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER` | Theme and visual presentation |

## Five supporting engineering engines
1. Spider Agent Engine — offline PLAN_ONLY task-envelope validator.
2. Spider Graph Engine — offline graph/DAG and caller-supplied snapshot validator.
3. Spider GitHub Insights — offline caller-supplied GitHub evidence validator.
4. Spider Web Framework — identity SVG and placement docs; executable framework not evidenced.
5. Spider Project Directory — offline single-entry catalogue validator.

## Four supporting domain/portfolio repositories
1. Zero-Trust Secret Backup Guardian — secret-safety policy, backup metadata and Owner-approved recovery contracts.
2. Personal AI Governance Memory Vault — approved memory/decision provenance and continuity governance.
3. Private Algorithm Free Utility Hub — existing lightweight utilities; preserve current Vanilla JS stack.
4. ALL-LIVE — reserved logical portfolio/status module; no repository assigned or substituted.

All supporting repositories remain separately owned. Licence/provenance review is required before code reuse. Runtime dispatch and cross-repository transport remain NOT IMPLEMENTED.
