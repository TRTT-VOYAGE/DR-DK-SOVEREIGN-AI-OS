# LOOP BOSS — DIAMOND KING LOOP

**Structure ID:** `TRTT-LOOP-BOSS-STRUCTURE-001`  
**Human Owner:** ABU TAHER  
**AI execution partner:** DIAMOND KING ASSISTANT  
**Status:** STRUCTURE SPECIFICATION + LOCAL VALIDATORS; runtime dispatch and integrations are not claimed.

> HUMAN LEADS. AI ASSISTS. GITHUB PROVES.

This directory is the single additive home for the 12-part LOOP BOSS structure. Existing `governance/`, `integrations/`, `engine/` and `operations/` remain canonical; this design references their records instead of duplicating registries or moving established code.

## Six operating hubs — connected system map

The complete [15-slot master blueprint](./architecture/MASTER-BLUEPRINT-100-PERCENT.md), [machine-readable registry](./architecture/master-blueprint-registry.json) and [repository identity audit](./architecture/repository-inventory-audit.md) cover six operating hubs, five primary supporting engines, four domain/portfolio slots and separately classified related candidates.

The [six-hub topology](./architecture/six-hub-system-map.mmd) connects the six canonical operating hubs: Factory / LOOP BOSS, Governance, CRM Product, Discovery, Publishing and Presentation. The [machine-readable contract](./architecture/six-hub-system-map.json) defines each hand-off, payload and status. DIAMOND KING ASSISTANT, GUP, TRTT LOOP, Spider Web and ONE CONTINUOUS WORK CYCLE are internal execution roles/components—not extra operating hubs. Canonical Discovery identity is `TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY` (Repository ID `1491147427`); each task still requires specific Owner authorization and GUP/LOOP BOSS gates. All edges are documented hand-offs only; runtime transport is NOT IMPLEMENTED.

## DIAMOND KING ASSISTANT ↔ LOOP BOSS ↔ TRTT LOOP

- **DIAMOND KING ASSISTANT** receives the Owner's request, prepares one bounded task envelope and reports verified outcomes.
- **LOOP BOSS** is the control plane: it validates authorization/scope, routes work and owns lifecycle plus STOP/HOLD decisions.
- **TRTT LOOP** executes the accepted seven-phase cycle: CONNECT → PLAN → BUILD → CHECK → VERIFY → REPORT → REPEAT.
- Results and evidence return through LOOP BOSS to the assistant and then to ABU TAHER.

The `♾️` Master Work Trigger starts one bounded, user-invoked work session under TheRules. It does not grant permissions or start background/unbounded work.

Formal interface: [DIAMOND KING ASSISTANT bridge](./integrations/diamond-king-assistant-bridge.json). **Status: CONTRACT ONLY — NOT RUNTIME CONNECTED.**

## SPIDER WEB LOOP ↔ GUP LOOP ↔ TRTT LOOP

The [Spider Web Loop contract](./loop/spider-loop/README.md) defines evidence-backed candidate selection, LOOP BOSS authorization, GUP planning and TRTT LOOP execution. Child PR creation remains blocked until ABU TAHER gives a separate explicit instruction. The cycle returns to Spider Web only after Owner-reviewed merge is independently verified. Contract only; no live cross-repository dispatcher is claimed.

## TRTT LOOP ↔ CONTINUOUS WORK CYCLE

TRTT LOOP now has a dedicated [continuity adapter](./loop/continuity/README.md) mapping all seven phase results into checkpoint requests. The [machine-readable execution state machine](./loop/architecture/execution-state-machine.json) defines the next-task acceptance gate. This is a documented interface only; runtime persistence and dispatch remain NOT IMPLEMENTED.

## ONE CONTINUOUS WORK CYCLE

The [Continuous Work Cycle engine](./continuous-work-cycle/README.md) preserves verified checkpoints, blocks duplicate replay and prepares one next-task proposal. It sits between TRTT LOOP results and LOOP BOSS lifecycle control. Every new task requires fresh LOOP BOSS acceptance; no background or unbounded execution is enabled.

## DIAMOND KING ASSISTANT module

The dedicated Assistant structure is defined in [assistant/](./assistant/README.md), with a role contract, decision boundaries, task-envelope schema, operating policy, example and offline validator/tests. It is an AI execution-partner specification—not a second controller or permission authority.

## Twelve LOOP BOSS parts

| # | Part | Directory |
|---:|---|---|
| 1 | [Architecture](./architecture/README.md) | `architecture/` |
| 2 | [Control Plane](./control-plane/README.md) | `control-plane/` |
| 3 | [Registry](./registry/README.md) | `registry/` |
| 4 | [Spider Web](./spider-web/README.md) | `spider-web/` |
| 5 | [GUP](./gup/README.md) | `gup/` |
| 6 | [LOOP / TRTT LOOP](./loop/README.md) | `loop/` |
| 7 | [Checks](./checks/README.md) | `checks/` |
| 8 | [Build](./build/README.md) | `build/` |
| 9 | [Evidence](./evidence/README.md) | `evidence/` |
| 10 | [Integrations](./integrations/README.md) | `integrations/` |
| 11 | [Governance](./governance/README.md) | `governance/` |
| 12 | [Tests](./tests/README.md) | `tests/` |

## Factory-level operating route

`SPIDER WEB CONNECT → OWNER-AUTHORIZED GUP PLAN → LOOP → CHECK → BUILD → VERIFY → REPEAT`

Part 06's TRTT LOOP contract defines the detailed execution phases inside the LOOP stage.

## Canonical references
- [Operating contract](../governance/docs/LOOP-BOSS-DIAMOND-KING-LOOP-OPERATING-CONTRACT.md)
- [12-part responsibility charter](../governance/docs/LOOP-BOSS-12-PART-RESPONSIBILITY-CHARTER.md)
- [Repository inventory](../governance/registry/repositories.json)
- [Current repository identity and relationship audit](./architecture/repository-inventory-audit.md)
- [Task envelope schema](../governance/schemas/control-plane-task.schema.json)
- [TheRules](https://github.com/TRTT-VOYAGE/TheRules)

## Validate
```bash
python loop-boss/validation/validate_structure.py
python loop-boss/assistant/validation/validate_assistant.py
python loop-boss/continuous-work-cycle/validation/validate_cycle.py
python -m unittest discover -s loop-boss/tests -v
```
The validators check structure and contracts only. They do not test GitHub permissions, external APIs, runtime dispatch, deployment or production readiness.

## Safety
One bounded task and one authorized target. Child PR creation requires a separate explicit Owner instruction after blueprint verification. No direct main writes, self-approval, merge, force-push or branch deletion. Private Vault and excluded repositories remain out of scope. Unknown authority or evidence means HOLD.
