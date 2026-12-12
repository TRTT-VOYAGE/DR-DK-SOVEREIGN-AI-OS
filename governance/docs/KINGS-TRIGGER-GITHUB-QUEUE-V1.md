# KING's Trigger — Phase 3 GitHub Queue and Durable Task State

**Repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
**Branch:** feature/kings-trigger-github-queue-v1-20261201  
**Phase:** 3 — GitHub queue integration  
**State model:** Phase 1 task-state schema v1  
**Execution:** Manual GitHub Actions dispatch; no Agent Bridge

## Commands

| Command | Required inputs | Durable behavior |
|---|---|---|
| `QUEUE_TASK` | Stable task ID, title, owner brief, macro stage, trigger ID | Creates one GitHub issue with the complete Phase 1-compatible JSON snapshot |
| `APPEND_CHECKPOINT` | Task ID, issue number, verified checkpoint, next step | Appends a checkpoint event as an issue comment |
| `VERIFY_TASK` | Task ID, issue number | Validates task identity and reports checkpoint event count |

Legacy trigger and PR inspection commands remain available.

## Idempotency

- Queue idempotency key is `kings-trigger:<task_id>`.
- Before issue creation, the workflow scans repository issues (open and closed).
- If the key already exists and the embedded task snapshot is valid, the existing issue is returned; no duplicate is created.
- A malformed existing record using the same key fails closed as an idempotency collision.
- Checkpoint event IDs are deterministic SHA-256 prefixes over task ID, checkpoint text and next-step text. An identical retry is ignored.

## Durable state and event history

The initial issue body contains a marked JSON block that conforms to the Phase 1 v1 task-state contract. The original snapshot is retained. Each checkpoint is appended as a comment with task ID, event ID, timestamp, completed step and next unfinished step. The comments are the append-only event history; the workflow never edits or deletes prior checkpoint comments.

The issue's open/closed state is not treated as an authoritative lifecycle status. The initial JSON status is `queued`; checkpoint comments record `checkpoint_pending`. A later phase may add an explicit governed transition command if required.

## Console handoff

The Counting Console generates copyable inputs for `QUEUE_TASK`. The user manually opens the Actions workflow, selects the command and copies each value into its matching field. The static page does not store credentials, call the GitHub API or dispatch the workflow.

## Permissions and safety

- Workflow is hard-scoped to `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`.
- Uses the workflow's built-in `GITHUB_TOKEN` with declared `issues: write`; no personal access token or secret values.
- No cross-repository writes, main-branch source writes, merge, production deployment, external publication, GitLab, Blogger, Telegram or Racing work.
- The task issue is durable state, not evidence that an AI runtime is running.
- A separately authorized and end-to-end tested Agent Bridge is still required before claiming that a GitHub button wakes ChatGPT.

## Automated checks

```sh
node --test tests/test_kings_trigger_queue.mjs
node --test tests/test_kings_trigger_ui.mjs
python scripts/validate_kings_trigger_state.py
python -m unittest tests.test_kings_trigger_state -v
```

## Manual acceptance — required before operational readiness

1. Dispatch `QUEUE_TASK` with one valid task ID; verify one issue and its JSON snapshot.
2. Dispatch the same task ID again; verify the exact same issue is returned and no duplicate is created.
3. Dispatch `APPEND_CHECKPOINT`; verify one comment with the task ID, event ID, checkpoint and next step.
4. Retry the identical checkpoint; verify no second comment is added.
5. Dispatch `VERIFY_TASK`; verify the correct issue and checkpoint count are reported.
6. Try an unknown issue number, PR number, mismatched task ID and malformed input; verify fail-closed behavior.
7. Test the console on Android Chrome and desktop; confirm copied fields map correctly.
8. Confirm no Agent Bridge, automatic ChatGPT wake-up or background execution is claimed.

**Exit gate:** CI and read-back must pass; manual GitHub Actions and device checks must be reported separately. Owner reviews and merges the PR. No agent merge.
