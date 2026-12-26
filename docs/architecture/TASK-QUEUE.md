# LOOP BOSS — TASK QUEUE

**Queue contract:** process in ascending ID order; one PENDING item per run.  
**Status vocabulary:** PENDING · DONE · FAIL · NOT TESTED  
**Evidence rule:** evidence links must point to a real GitHub run, PR, commit or report comment. Never invent evidence.

| ID | Job | Status | Candidate branch | Evidence |
|---|---|---|---|---|
| 001 | First operational hand-off: prepare one scoped change on a feature branch, then open/reuse its Draft PR and post the read-back report | NOT TESTED | `dispatch-input` | [Runbook](LOOP-BOSS-RUNBOOK.md) · [Workflow](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/blob/main/.github/workflows/loop-boss.yml) |
| 002 | Verify scheduled execution after this workflow is merged to the default branch | NOT TESTED | `-` | [Runbook](LOOP-BOSS-RUNBOOK.md) |
| 003 | Verify the manual Owner gate with LOOP_BOSS_OWNER_LOGIN configured | NOT TESTED | `-` | [Workflow](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/blob/main/.github/workflows/loop-boss.yml) |
| 004 | Verify that a fork-originated pull request does not trigger this workflow | NOT TESTED | `-` | [Workflow](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/blob/main/.github/workflows/loop-boss.yml) |
| 005 | Verify NO WORK exits when no PENDING jobs remain | NOT TESTED | `-` | [Runbook](LOOP-BOSS-RUNBOOK.md) |
| 006 | Verify one report comment's counts against GitHub PR read-back | NOT TESTED | `-` | [Runbook](LOOP-BOSS-RUNBOOK.md) |

## Queue update rule

A job becomes DONE only after the actual run, PR state and report comment have been read back. The workflow token is intentionally read-only for repository contents, so it cannot update this file itself. Update statuses in a separate reviewed change with the evidence URL. A PENDING row is not a claim that the job has run.
