# Architecture — Part 01

Own the LOOP BOSS component map, six-hub topology, responsibility charter, supporting repository references, source-of-truth boundaries and decision records. Keep the 12 internal LOOP BOSS parts distinct from the six operating hubs and the supporting repository layer.

## Six operating hubs

| Hub | Canonical repository | Responsibility |
|---|---|---|
| Factory / LOOP BOSS | `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` | Orchestration, task routing and evidence |
| Governance | `TRTT-VOYAGE/TheRules` | Owner authority and authorization |
| CRM Product | `TRTT-VOYAGE/TRTT-CLIENTFLOW` | CRM product logic and workflows |
| Discovery | `TRTT-VOYAGE/GitHub-SEO-Spider-Web-` | Public discovery and navigation |
| Publishing | `TRTT-VOYAGE/TRTT-Voyage-Publishing-Website` | Editorial and publishing product |
| Presentation | `TRTT-VOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER` | Theme and visual presentation |

## Six-hub responsibility charter

- [Human-readable responsibility charter](./six-hub-responsibility-charter.md)
- [Machine-readable responsibility charter](./six-hub-responsibility-charter.json)

ABU TAHER remains Human Owner and final authority. LOOP BOSS coordinates and gates tasks; each hub owns its own repository, data, licence, runtime and releases. Hand-offs do not transfer permissions or ownership. Discovery remains HOLD until its canonical repository identity is reconciled. The charter documents responsibilities only; it does not appoint maintainers or enable runtime integration.

## Supporting repository layer

These are supporting candidates, **not additional hubs**. README and selected source/contract files were inspected on each default branch. The five repos expose offline structural validators or identity assets, not live integrations. GitHub licence metadata/root licence declarations were not verified; full licence/provenance review and test execution remain pending. No routing or write permission is granted.

| Supporting repository | Proposed responsibility (name-based; pending source inspection) |
|---|---|
| `TRTT-VOYAGE/TRTT-Spider-Agent-Engine` | PLAN_ONLY task-envelope structural validation; no execution |
| `TRTT-VOYAGE/TRTT-Spider-Graph-Engine` | Offline graph topology/DAG validation and caller-supplied registry snapshot mapping |
| `TRTT-VOYAGE/TRTT-Spider-GitHub-Insights` | Offline structural validation of caller-supplied GitHub evidence snapshots |
| `TRTT-VOYAGE/TRTT-Spider-Web-Framework` | LOOP BOSS identity SVG and asset-placement documentation; no framework code found in inspected tree |
| `TRTT-VOYAGE/TRTT-Spider-Project-Directory` | Offline single-entry project-directory structural validation; not a fleet registry or crawler |

`TRTT-VOYAGE/TRTT-Repo-Standards` was not added: GitHub returned 404 during existence verification. Recheck its canonical name/access before including it.

## Connection artifacts
- [Machine-readable six-hub + supporting-layer map](./six-hub-system-map.json)
- [Mermaid system map](./six-hub-system-map.mmd)
- [Offline validator](./validate_six_hub_map.py)
- [Deterministic test](../tests/test_six_hub_map.py)

DIAMOND KING ASSISTANT, GUP, TRTT LOOP, Spider Web and ONE CONTINUOUS WORK CYCLE remain internal execution roles/components—not extra hubs. Supporting references do not imply API, shared database, event-bus or runtime integration. Each repository retains its own source, data, licence and release responsibility.

**Unresolved Discovery identity discrepancy:** Discovery routing remains HOLD until ABU TAHER reconciles the canonical repository name. Permanently excluded repositories remain outside this map.

**Status:** SELECTED SOURCE/CONTRACT REVIEW COMPLETE; full code audit, test execution, licence/provenance verification and runtime integration NOT DONE. Cross-repository runtime NOT IMPLEMENTED; production readiness NOT CLAIMED.

## Blueprint readiness package

- [Blueprint readiness matrix](./blueprint-readiness-matrix.md)
- [Owner decision register](./owner-decision-register.md)
- [Dependency and hand-off matrix](./dependency-handoff-matrix.json)
- [Supporting repository assessment](./supporting-repository-assessment.json)
- [Offline readiness validator](./validate_blueprint_readiness.py)

The readiness package distinguishes completed documentation work from Owner-only decisions, unexecuted tests, licence/provenance checks and runtime work. It does not convert an unresolved gate into PASS.

## GUP Loop responsibility connection

GUP is the shared cross-hub task planner and Child PR preflight gate. It is an internal component, not a seventh operating hub. It resolves one owning hub, confirms the canonical repository and its responsibility/data boundary, then returns one bounded Child PR plan to LOOP BOSS. TRTT LOOP starts only after LOOP BOSS accepts the task envelope.

- [GUP responsibility contract](../gup/contract.json)
- [GUP operating guide](../gup/README.md)
- [Spider Web ↔ GUP Loop contract](../loop/spider-loop/contract.json)

No permission transfer, cross-hub data access, multi-repository fan-out, automatic merge or runtime dispatch is implied. Discovery remains HOLD pending canonical identity reconciliation.
