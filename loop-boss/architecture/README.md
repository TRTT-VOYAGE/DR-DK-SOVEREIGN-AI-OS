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

These are supporting candidates, **not additional hubs**. GitHub API existence was verified for each; source code, current purpose, licence, ownership details and technical fit have not yet been inspected. No routing or write permission is granted.

| Supporting repository | Proposed responsibility (name-based; pending source inspection) |
|---|---|
| `TRTT-VOYAGE/TRTT-Spider-Agent-Engine` | Discovery-agent processing and candidate enrichment |
| `TRTT-VOYAGE/TRTT-Spider-Graph-Engine` | Relationship graph processing |
| `TRTT-VOYAGE/TRTT-Spider-GitHub-Insights` | GitHub metadata and insight extraction |
| `TRTT-VOYAGE/TRTT-Spider-Web-Framework` | Reusable Spider Web framework components |
| `TRTT-VOYAGE/TRTT-Spider-Project-Directory` | Repository catalogue and project-directory presentation |

`TRTT-VOYAGE/TRTT-Repo-Standards` was not added: GitHub returned 404 during existence verification. Recheck its canonical name/access before including it.

## Connection artifacts
- [Machine-readable six-hub + supporting-layer map](./six-hub-system-map.json)
- [Mermaid system map](./six-hub-system-map.mmd)
- [Offline validator](./validate_six_hub_map.py)
- [Deterministic test](../tests/test_six_hub_map.py)

DIAMOND KING ASSISTANT, GUP, TRTT LOOP, Spider Web and ONE CONTINUOUS WORK CYCLE remain internal execution roles/components—not extra hubs. Supporting references do not imply API, shared database, event-bus or runtime integration. Each repository retains its own source, data, licence and release responsibility.

**Unresolved Discovery identity discrepancy:** Discovery routing remains HOLD until ABU TAHER reconciles the canonical repository name. Permanently excluded repositories remain outside this map.

**Status:** DOCUMENTED CANDIDATE REFERENCES ONLY. Supporting source inspection and technical-fit validation NOT DONE; cross-repository runtime NOT IMPLEMENTED; production readiness NOT CLAIMED.

## GUP Loop responsibility connection

GUP is the shared cross-hub task planner and Child PR preflight gate. It is an internal component, not a seventh operating hub. It resolves one owning hub, confirms the canonical repository and its responsibility/data boundary, then returns one bounded Child PR plan to LOOP BOSS. TRTT LOOP starts only after LOOP BOSS accepts the task envelope.

- [GUP responsibility contract](../gup/contract.json)
- [GUP operating guide](../gup/README.md)
- [Spider Web ↔ GUP Loop contract](../loop/spider-loop/contract.json)

No permission transfer, cross-hub data access, multi-repository fan-out, automatic merge or runtime dispatch is implied. Discovery remains HOLD pending canonical identity reconciliation.
