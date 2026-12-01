# KING's Trigger Console v1

A static, mobile-first UI for the DR-DK SOVEREIGN AI OS Counting Trigger workflow.

## Open locally

Open the index.html file in a modern browser. No build step, package installation, API key, account or external JavaScript dependency is required.

## Included

- One-task intake with a stable task ID and the existing Phase 1 task-state v1 shape.
- Six-stage roadmap and 100-trigger ID fields.
- One verified checkpoint and one next unfinished step.
- Contextual NEXT STEP prompt tied to the task ID and latest checkpoint.
- Copyable GitHub Actions task details and a link to the existing Sovereign Trigger workflow.
- Accessible status messages and responsive mobile/desktop layout.

## Deliberate Phase 2 boundary

This is a local-only UI. The task draft and checkpoints exist only in the current browser tab. Refreshing or closing the tab loses them. The UI does not write GitHub Issues, update task-state files, invoke GitHub Actions, access secrets, or wake ChatGPT. The existing workflow remains the durable queue mechanism, and Phase 3 will add the idempotent queue/state integration.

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
10. Confirm no request is sent to any API and no secret is requested.
