# KING's Trigger Console v1

A static, mobile-first UI for the DR-DK SOVEREIGN AI OS Counting Trigger workflow.

## Open locally

Open the index.html file in a modern browser. No build step, package installation, API key, account or external JavaScript dependency is required.

## Included

- One-task intake with a stable task ID and the existing Phase 1 task-state v1 shape.
- Six-stage roadmap and 100-trigger ID fields.
- One verified checkpoint and one next unfinished step.
- Contextual NEXT STEP prompt tied to the task ID and latest checkpoint.
- Copyable `QUEUE_TASK` workflow inputs (stable task ID, title, roadmap stage, trigger ID and owner brief) and a direct link to GitHub Actions.
- Accessible status messages and responsive mobile/desktop layout.

## Deliberate Phase 2 boundary

This remains a local-only UI: drafts/checkpoints in the tab are not persisted by the page. Copy the generated `QUEUE_TASK` fields into the manual GitHub Actions workflow to create a durable issue containing the Phase 1 task-state JSON. Repeating the same task ID returns the existing issue. Use `APPEND_CHECKPOINT` to append an idempotent checkpoint comment and `VERIFY_TASK` to inspect the durable record. The page never stores a GitHub token, calls the GitHub API or dispatches Actions itself.

Do not describe the UI as an autonomous agent or a durable task store. A separately authorized and end-to-end tested Agent Bridge is still required for automatic AI execution.

## Manual acceptance

1. Open index.html on a narrow phone viewport and a desktop viewport.
2. Submit an empty form; confirm a helpful validation message.
3. Prepare one task; confirm one stable task ID and queued state.
4. Record a checkpoint; confirm the count increments and the state becomes checkpoint_pending.
5. Try NEXT STEP before a checkpoint; it must be disabled.
6. Create NEXT STEP after a checkpoint; confirm it includes the same task ID, checkpoint and next unfinished step.
7. Copy task details and NEXT STEP; verify the copied content.
8. Clear the draft; confirm all local task data is cleared.
9. Refresh the page; confirm the task is not presented as persisted.
10. Confirm the page itself sends no API request and asks for no secret. Separately dispatch `QUEUE_TASK`, retry the same task ID and confirm the same issue is returned; append a checkpoint twice and confirm only one event comment exists.
