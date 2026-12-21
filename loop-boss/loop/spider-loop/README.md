# Spider Web Loop ↔ GUP Loop

**Contract:** `TRTT-SPIDER-GUP-LOOP-001`  
**Controller:** LOOP BOSS  
**Execution coordinator:** TRTT LOOP  
**Human Owner / final authority:** ABU TAHER  
**AI execution partner:** DIAMOND KING ASSISTANT  
**Status:** DOCUMENTED INTERFACE ONLY — no live cross-repository dispatch or autonomous worker is claimed.

## Purpose

Connect the Spider Web's evidence-backed repository/task discovery to GUP's one-Child-PR planning cycle, then return to Spider Web only after the current task has a verified terminal outcome.

## Operating cycle

`SPIDER WEB SELECT → LOOP BOSS GATE → GUP PLAN & PREFLIGHT → RESOLVE SINGLE OWNING HUB → LOOP BOSS ACCEPT TASK ENVELOPE → TRTT LOOP CONNECT → PLAN → BUILD → CHECK → VERIFY → REPORT → OWNER REVIEW / MERGE → VERIFY MERGE → RETURN TO SPIDER WEB`

- **Spider Web SELECT:** produce one candidate with canonical repository identity, graph/evidence references, task rationale and observed freshness.
- **LOOP BOSS GATE:** verify Owner authorization, eligible public repository, exclusions, canonical identity, scope, duplicate state and current branch/base evidence. Missing or conflicting evidence means HOLD.
- **GUP PLAN & PREFLIGHT:** define one small, non-security, non-duplicate Child PR for one repository, exact allowed paths, acceptance criteria, dependencies and expected checks.
- **RESOLVE SINGLE OWNING HUB:** identify exactly one accountable Hub and its canonical repository; ambiguity means HOLD.
- **LOOP BOSS ACCEPT TASK ENVELOPE:** independently validate authorization, identity, scope, preflight evidence and stop conditions before execution.
- **TRTT LOOP:** execute the accepted task through CONNECT → PLAN → BUILD → CHECK → VERIFY → REPORT. CHECK covers the exact current head; stale or missing checks are not PASS.
- **OWNER REVIEW / MERGE:** ABU TAHER retains review and merge authority, subject to explicit delegated Child-PR authorization where applicable. DIAMOND KING ASSISTANT cannot self-approve or bypass merge gates.
- **VERIFY MERGE:** confirm the PR is actually merged and capture merge commit SHA. A closed-unmerged PR, pending review, failed check or unknown merge state is HOLD/BLOCKED, not a return signal.
- **RETURN:** only a verified terminal result may close the current cycle and propose a new Spider Web selection. The next task requires a fresh authorization/task envelope.

## Six-Hub GUP responsibility bridge

GUP is the shared planner/preflight component, not a seventh hub. After LOOP BOSS validates the candidate, GUP must resolve exactly one owning hub from the [six-hub responsibility charter](../../architecture/six-hub-responsibility-charter.md), confirm the canonical repository and capture the hub's responsibility/data boundary. It returns one scoped plan to LOOP BOSS; TRTT LOOP starts only after LOOP BOSS accepts the task envelope.

If the owning hub, repository identity, authorization or evidence cannot be established, the task is HOLD. No multi-hub fan-out or implied cross-hub data access is permitted.

## Interfaces

- Candidate input: `schemas/spider-task.schema.json`
- Cycle and transition rules: `contract.json`
- Safety and return gate: `policies/loop-policy.json`
- Offline structural checks: `validation/validate_spider_loop.py`
- Deterministic tests: `../../tests/test_spider_loop.py`

## Hard boundaries

- One bounded session, one authorized repository, one focused Child PR.
- Never access or modify permanently excluded repositories.
- Discovery identity conflict, unknown ownership, stale graph, duplicate PR, changed base/head, unsupported dependency or missing authorization => HOLD.
- No Mother PR, security PR, silent fan-out, background execution, infinite retry, automatic permission renewal, self-approval, unauthorized merge, direct default-branch write, force-push or branch deletion.
- A graph edge or repository link is not proof of API/runtime integration.
- The cycle does not dispatch work across repositories; it defines the hand-off contract only.

## Readiness

`DOCUMENTED_INTERFACE_ONLY`; live Spider Web ingestion, GUP dispatch, runtime orchestration, automatic merge detection and persistent cycle state are `NOT_IMPLEMENTED` / `NOT_VERIFIED`. Production readiness is not claimed.
