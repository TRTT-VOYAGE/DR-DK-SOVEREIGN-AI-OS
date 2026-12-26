# LOOP BOSS — AUTO MACHINE RUNBOOK

**Status:** DRAFT — NOT TESTED  
**Owner:** Abu Taher  
**Repository:** TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE  
**Workflow:** `.github/workflows/loop-boss.yml`  
**Queue:** [TASK-QUEUE.md](TASK-QUEUE.md)

> HUMAN LEADS. AI ASSISTS. GITHUB PROVES. NO CHEATING.

## 1. The human Owner starts each run

1. Prepare a scoped change on an existing feature branch.
2. Open **Actions → LOOP BOSS — Owner-Gated Draft PR Runner → Run workflow**.
3. Select the trusted branch containing this workflow and queue file.
4. Enter the candidate `head_branch` and a short `task_prompt`.
5. Press **Run workflow**.

Manual dispatch is the only trigger. There is no schedule, cron trigger, push trigger, background polling, or hidden auto-run. Set the repository Actions variable `LOOP_BOSS_OWNER_LOGIN` to the exact GitHub login authorized to press the button. Until that variable is configured, manual dispatch stops. Do not put a token or credential in that variable or in any file.

## 2. What the machine actually does

This workflow is a bounded GitHub PR hand-off controller:

- Reads the first PENDING row in TASK-QUEUE.md.
- Requires an already-prepared feature branch; it does not invent code or create commits.
- Creates one Draft PR against `main`, or reuses the existing open Draft PR for that same branch.
- Reads the PR back from GitHub and obtains the head SHA, changed-file count, additions, deletions and commit count.
- Posts one report comment containing those read-back values and the workflow run link.
- Never approves, marks ready, merges, releases or deploys.

**Important capability boundary:** this workflow is not an AI coding agent. The requested permission set includes `contents: read`, which deliberately prevents the Actions token from creating or editing repository files/branches. No external model endpoint or agent credential is configured. Therefore the 30-minute job is an orchestration ceiling, not a promise that an AI worker will autonomously write code for 30 minutes. A separate authorized worker must prepare the candidate branch; this workflow packages it as a Draft PR and records evidence.

## 3. Task queue order

TASK-QUEUE.md is the ordered source of work. Only the first PENDING item is selected per run. Each row has an ID, task, status, candidate branch and evidence link.

Allowed statuses:

- `PENDING` — eligible for selection, but not proof that work has begun.
- `DONE` — only after completion and GitHub read-back evidence.
- `FAIL` — an attempted task failed; include the run/comment evidence.
- `NOT TESTED` — not executed or not verified.

The initial queue is deliberately inactive: every job starts NOT TESTED, so an Owner-started manual dispatch reports NO WORK rather than attempting an unprepared branch. Move a job to PENDING only when its prepared feature branch exists and is ready for PR hand-off.

A task status is not automatically changed by this workflow: the token has no contents-write permission. Update queue status through a separate reviewed PR after evidence exists. Do not mark a task DONE because a Draft PR was merely opened.

## 4. Human-controlled run window and stop conditions

- `timeout-minutes: 30` is the hard maximum for one Owner-started Actions job.
- GitHub Actions does not wake this runner on a timer or on a push. The human Owner is the cron and explicitly starts each run.
- The runner does not ask follow-up questions. Missing candidate branch, missing Owner variable, unavailable branch, non-Draft existing PR or API failure causes a fail-closed stop and a visible workflow error.
- Stop on Red Zone, the same failure three times, or the 30-minute job timeout.
- The workflow uses a single concurrency group with `cancel-in-progress: false`; queued runs wait instead of cancelling an active run.
- If there are zero PENDING queue items, the runner writes **NO WORK** to the run summary and exits immediately. It does not sleep or consume the remaining window.

## 5. Public-repository safety guards

- The only trigger is `workflow_dispatch`. There is no schedule, cron, push, `pull_request` or `pull_request_target` trigger. Nothing runs until the human Owner explicitly starts it.
- Manual dispatch is gated by `LOOP_BOSS_OWNER_LOGIN`.
- Token permissions are exactly `contents: read`, `pull-requests: write`, `issues: write`. There is no merge permission and no contents-write permission.
- No credential, token value, API key or secret is stored in this repository. GitHub's short-lived `github.token` is supplied to the running job by the platform and is not written to a file or log.
- The workflow does not use a PAT or any repository secret.
- One run processes at most one queue item and creates/reuses at most one Draft PR, then posts one report comment.

## 6. Truth boundary — clock is not live

**The Owner is the cron. There is no autonomous clock.**

A workflow file in a Draft PR does not run by itself. After any future Owner-authorized merge, the runner still requires an explicit Owner manual dispatch and a matching `LOOP_BOSS_OWNER_LOGIN` variable. A successful Actions run proves only the steps that actually ran; it does not prove autonomous AI coding, cross-repository dispatch, production automation or deployment.

## 7. Recovery

1. Read the failed run log and exact failing step.
2. Record the failure against the queue item with the run URL.
3. Retry only after correcting the cause.
4. After the same failure occurs three times, stop and mark the task FAIL or BLOCKED; do not loop indefinitely.
5. Keep the Draft PR open for Owner review. Merge remains outside this workflow.

**HUMAN LEADS. AI ASSISTS. GITHUB PROVES. NO CHEATING.**
