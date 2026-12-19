# LOOP — Part 06

**TRTT LOOP is the execution cycle inside LOOP BOSS.** LOOP BOSS controls intake, authorization, routing, lifecycle state and stop/hold decisions; TRTT LOOP executes the approved bounded task and returns evidence.

Read the [TRTT LOOP Execution Contract](./TRTT-LOOP-EXECUTION-CONTRACT.md).

## Execution sequence

`CONNECT → PLAN → BUILD → CHECK → VERIFY → REPORT → REPEAT`

- **CONNECT:** confirm approved Spider Web registry entry, repository identity, instructions, exclusions, ownership and existing PRs.
- **PLAN:** GUP prepares one authorized, meaningful, non-duplicate Child PR plan.
- **BUILD:** implement only approved scope on a feature branch.
- **CHECK:** validate exact head SHA, diff, tests, required checks, reviews and policy gates.
- **VERIFY:** read back GitHub state and distinguish PASS from NOT TESTED / NOT VERIFIED.
- **REPORT:** return PR link, changed paths, commit/head SHA, check evidence, blockers and Owner action.
- **REPEAT:** continue only with another independently authorized and eligible task.

The factory-level routing remains `SPIDER WEB CONNECT → GUP CHILD PR → LOOP → CHECK → BUILD → VERIFY → REPEAT`. The sequence above specifies the execution phases carried by TRTT LOOP within the LOOP stage.

## Handoff and safety

Every task must carry a unique ID, authorization reference, one repository/base branch, allowed paths, acceptance criteria, expected checks, evidence references and stop conditions. Each phase returns its status and evidence references.

Stop and return control to LOOP BOSS on missing authority, excluded or unverified targets, duplicates, scope drift, stale heads, failed or missing required checks, unmet reviews, or privacy/licensing/provenance/dependency concerns. Retries are bounded and idempotent.

One trigger starts one bounded session. No background execution, silent fan-out, direct default-branch write, self-approval, merge, force-push, branch deletion, deployment or publication authority is created.

**LOOP BOSS CONTROLS. TRTT LOOP EXECUTES. ABU TAHER LEADS.**
