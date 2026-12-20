# Architecture — Part 01

Own the LOOP BOSS component map, six-hub topology, responsibility charter, five supporting repository references, source-of-truth boundaries and decision records. The repository topology contains **six operating-hub slots plus five supporting-repository slots (11 total)**. Discovery remains one unresolved slot with two competing repository candidates.

## 11-repository topology

| Layer | Slot | Repository | Responsibility / state |
|---|---:|---|---|
| Operating hub | 1 | `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` | Factory / LOOP BOSS |
| Operating hub | 2 | `TRTT-VOYAGE/TheRules` | Governance |
| Operating hub | 3 | `TRTT-VOYAGE/TRTT-CLIENTFLOW` | CRM Product |
| Operating hub | 4 | **Discovery — OWNER HOLD** | Two conflicting candidates; see D-001 |
| Operating hub | 5 | `TRTT-VOYAGE/TRTT-Voyage-Publishing-Website` | Publishing |
| Operating hub | 6 | `TRTT-VOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER` | Presentation |
| Supporting | 7 | `TRTT-VOYAGE/TRTT-Spider-Agent-Engine` | PLAN_ONLY task-envelope validation |
| Supporting | 8 | `TRTT-VOYAGE/TRTT-Spider-Graph-Engine` | Offline graph/DAG validation |
| Supporting | 9 | `TRTT-VOYAGE/TRTT-Spider-GitHub-Insights` | Offline GitHub evidence-snapshot validation |
| Supporting | 10 | `TRTT-VOYAGE/TRTT-Spider-Web-Framework` | Identity SVG assets and placement docs only |
| Supporting | 11 | `TRTT-VOYAGE/TRTT-Spider-Project-Directory` | Offline single-entry catalogue validation |

**Identity accuracy:** ten endpoint names are resolved; the Discovery hub slot is not. Its candidates are `TRTT-VOYAGE/GitHub-SEO-Spider-Web-` and `TRTT-VOYAGE/TRTT-VOYAGE-DISCOVERY-HUB`. Neither is selected by this architecture update. Discovery-specific routing stays HOLD.

## Six operating hubs

| Hub | Canonical repository | Responsibility |
|---|---|---|
| Factory / LOOP BOSS | `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` | Orchestration, task routing and evidence |
| Governance | `TRTT-VOYAGE/TheRules` | Owner authority and authorization |
| CRM Product | `TRTT-VOYAGE/TRTT-CLIENTFLOW` | CRM product logic and workflows |
| Discovery | OWNER DECISION REQUIRED — D-001 | Public discovery and navigation; routing HOLD |
| Publishing | `TRTT-VOYAGE/TRTT-Voyage-Publishing-Website` | Editorial and publishing product |
| Presentation | `TRTT-VOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER` | Theme and visual presentation |

## Six-hub responsibility charter

- [Human-readable responsibility charter](./six-hub-responsibility-charter.md)
- [Machine-readable responsibility charter](./six-hub-responsibility-charter.json)

ABU TAHER remains Human Owner and final authority. LOOP BOSS coordinates and gates tasks; each hub owns its own repository, data, licence, runtime and releases. Hand-offs do not transfer permissions or ownership. Discovery remains HOLD until its canonical repository identity is reconciled. The charter documents responsibilities only; it does not appoint maintainers or enable runtime integration.

## Supporting repository layer and build order

These are supporting candidates, **not additional hubs**. Selected source/contract review found offline validators or identity assets, not live integrations. Licence metadata/root licence declarations remain unverified; full provenance review and source-repository tests remain pending. No routing or write permission is granted.

| Build priority | Supporting repository | LOOP BOSS integration target | Observed role / boundary |
|---:|---|---|---|
| 1 | `TRTT-VOYAGE/TRTT-Spider-Agent-Engine` | GUP | PLAN_ONLY task-envelope validation; no execution |
| 2 | `TRTT-VOYAGE/TRTT-Spider-Graph-Engine` | Spider Web | Offline graph topology/DAG and caller-supplied snapshot validation |
| 3 | `TRTT-VOYAGE/TRTT-Spider-GitHub-Insights` | Checks / Evidence | Offline structural validation of caller-supplied GitHub evidence snapshots |
| 4 | `TRTT-VOYAGE/TRTT-Spider-Web-Framework` | Factory / Presentation assets | Identity SVG artwork and placement guide; no framework code found |
| 5 | `TRTT-VOYAGE/TRTT-Spider-Project-Directory` | Registry | Offline single-entry catalogue validation; not a fleet registry or crawler |

**Build sequence:** Agent Engine → Graph Engine → GitHub Insights → Web Framework assets → Project Directory. This is a proposed dependency order, not a claim that implementation has started or completed. Each repository is handled as a separate bounded task: Owner authorization → GUP preflight → LOOP BOSS acceptance → TRTT LOOP build/check/verify → evidence return. One repository per task; no silent fan-out.

`TRTT-VOYAGE/TRTT-Repo-Standards` remains excluded because GitHub returned 404 during existence verification. Recheck its canonical name/access before inclusion.

## Connection artifacts

- [Machine-readable six-hub + five-supporting-repository topology](./six-hub-system-map.json)
- [Mermaid 11-slot system map](./six-hub-system-map.mmd)
- [Offline topology validator](./validate_six_hub_map.py)
- [Deterministic topology test](../tests/test_six_hub_map.py)
- [Dependency and hand-off matrix](./dependency-handoff-matrix.json)

DIAMOND KING ASSISTANT, GUP, TRTT LOOP, Spider Web and ONE CONTINUOUS WORK CYCLE remain internal execution roles/components—not additional repositories or hubs. Supporting references connect to LOOP BOSS through documented GUP-gated hand-off contracts only. Dashed edges do not imply API, shared database, event-bus or runtime integration. Each repository retains its own source, data, licence and release responsibility.

## Owner decisions and readiness

- D-001: Discovery canonical repository identity — HOLD.
- D-002: Named hub maintainers — not assigned.
- D-003: Supporting repository licence/provenance approval — required before reuse or routing.
- Supporting-repository source tests were not run as part of the sampled review.
- Cross-repository runtime, live transport and automatic dispatch remain NOT IMPLEMENTED.
- Production readiness is NOT CLAIMED.

## Blueprint readiness package

- [Blueprint readiness matrix](./blueprint-readiness-matrix.md)
- [Owner decision register](./owner-decision-register.md)
- [Dependency and hand-off matrix](./dependency-handoff-matrix.json)
- [Supporting repository assessment](./supporting-repository-assessment.json)
- [Offline readiness validator](./validate_blueprint_readiness.py)

The readiness package distinguishes completed documentation work from Owner-only decisions, unexecuted tests, licence/provenance checks and runtime work. It does not convert an unresolved gate into PASS.

## GUP Loop responsibility connection

GUP is the shared cross-hub task planner and Child PR preflight gate. It is an internal component, not a seventh operating hub. For each of the five supporting repositories, GUP must verify one-repository scope, Owner authorization, canonical identity, exclusions, licence/provenance, duplicate work, base branch/SHA, allowed paths, acceptance criteria and stop conditions. It returns one bounded Child PR plan to LOOP BOSS. TRTT LOOP starts only after LOOP BOSS accepts the task envelope.

- [GUP responsibility contract](../gup/contract.json)
- [GUP operating guide](../gup/README.md)
- [Spider Web ↔ GUP Loop contract](../loop/spider-loop/contract.json)

No permission transfer, cross-hub data access, multi-repository fan-out, automatic merge or runtime dispatch is implied. Discovery remains HOLD pending canonical identity reconciliation.
