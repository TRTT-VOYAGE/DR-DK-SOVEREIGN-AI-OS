# TRTT LOOP — Execution Contract

**Contract ID:** `TRTT-LOOP-EXECUTION-001`  
**Parent system:** LOOP BOSS — DIAMOND KING LOOP  
**Canonical home:** `loop-boss/loop/`  
**Human Owner:** ABU TAHER  
**AI execution partner:** DIAMOND KING ASSISTANT  
**Status:** DOCUMENTED EXECUTION CONTRACT — runtime automation is not claimed.

## 1. Relationship and assistant connection

**DIAMOND KING ASSISTANT is the AI execution partner. LOOP BOSS is the controller. TRTT LOOP is the bounded execution cycle.**

The assistant receives ABU TAHER's request and prepares a scoped task envelope. LOOP BOSS validates authority, repository identity, exclusions, duplication and allowed paths; it owns routing, lifecycle state and STOP/HOLD decisions. Only an accepted envelope is passed to TRTT LOOP. TRTT LOOP returns phase results and evidence to LOOP BOSS, which returns the outcome to the assistant for reporting to ABU TAHER.

The `♾️` trigger means one user-invoked, bounded work session under TheRules. It does not create permissions, run in the background or authorize unbounded repetition. The formal logical interface is [DIAMOND KING ASSISTANT bridge](../integrations/diamond-king-assistant-bridge.json).

## 2. Execution sequence

| Step | Action | Required output |
|---|---|---|
| 1 | CONNECT | Confirm approved Spider Web registry entry, repository identity, instructions, exclusions, ownership and existing PRs. |
| 2 | PLAN | GUP prepares one authorized, meaningful, non-duplicate Child PR plan with paths and acceptance criteria. |
| 3 | BUILD | Implement only the approved scope on a feature branch; never write directly to the default branch. |
| 4 | CHECK | Validate exact head SHA, diff, tests, required checks, review requirements and policy gates. |
| 5 | VERIFY | Read back GitHub state and evidence; distinguish PASS from NOT TESTED / NOT VERIFIED. |
| 6 | REPORT | Return PR link, changed paths, commit/head SHA, check evidence, blockers and Owner action. |
| 7 | REPEAT | Start another bounded task only when independently authorized and eligible. |

The earlier phrase `SPIDER WEB CONNECT → GUP CHILD PR → LOOP → CHECK → BUILD → VERIFY → REPEAT` describes the overall factory routing. The TRTT LOOP execution sequence above defines the work cycle inside the LOOP stage; BUILD and CHECK are explicit phases, with CHECK preceding and following implementation when required by the task.

## 3. Handoff contract

Every task passed from LOOP BOSS to TRTT LOOP must carry:
- unique task/request ID and idempotency key;
- authorization reference and approval level;
- one repository, base branch and intended feature branch;
- allowed paths and prohibited paths;
- task purpose, acceptance criteria and relevant dependencies;
- expected tests/checks and evidence destinations;
- stop conditions and Owner-only actions.

Each phase returns: `task_id`, `phase`, `status`, `input_refs`, `output_refs`, `head_sha` when applicable, `evidence_refs`, and `blocker` when applicable.

## 4. Stop / HOLD conditions

Stop and return control to LOOP BOSS when authority is missing or ambiguous; the target is excluded, private or externally governed; a duplicate or conflicting PR exists; scope drifts; the head is stale; a required check is missing, pending, skipped or failed; review requirements are unmet; or privacy, licensing, provenance, dependency or security concerns arise.

Retries must be bounded and idempotent. No infinite loop, background execution, silent fan-out, self-approval, merge, force-push, branch deletion, direct default-branch write, deployment or publication authority is created by this contract.

## 5. Authority and readiness

ABU TAHER remains Human Owner and final authority. The assistant may prepare and verify authorized work but may not self-approve or merge. Owner review and merge remain controlling.

This document defines the interface and sequence only. Runtime orchestration, cross-repository dispatch, live integrations and production readiness remain `NOT IMPLEMENTED` / `NOT VERIFIED` until separately implemented, authorized and evidenced.

**DIAMOND KING ASSISTANT HANDS OFF. LOOP BOSS CONTROLS. TRTT LOOP EXECUTES. ABU TAHER LEADS. GITHUB PROVES.**
