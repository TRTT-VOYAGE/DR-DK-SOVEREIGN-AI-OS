# KING's Trigger Counting Console — Phase 2

**Repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
**Phase:** 2 — Counting Trigger UI  
**Status:** Implementation candidate; CI and manual device checks pending.

## Purpose

Provide one clear, mobile-first intake and checkpoint interface while preserving the existing Diamond Brain dashboard and Sovereign Trigger Actions workflow.

## UI behavior

- Capture one owner task brief, six-stage roadmap stage and 100-trigger ID.
- Create a stable task ID and a local draft matching the Phase 1 task-state v1 contract.
- Record a verified checkpoint and one next unfinished step.
- Generate a NEXT STEP prompt that includes the same task ID, checkpoint and next step.
- Copy explicit GitHub `QUEUE_TASK` inputs for the durable task queue workflow.
- Link directly to the existing Actions workflow.

## Deliberate limits

- Draft and checkpoint state exists only in the current browser tab. Refresh/close loses it.
- This UI does not write GitHub Issues, invoke workflow_dispatch, access secrets, or call an AI runtime.
- GitHub Actions queue issue remains the durable record until Phase 3 queue/state integration.
- Agent Bridge and automatic ChatGPT wake-up remain NOT VERIFIED.
- No Racing, GitLab, Blogger, Telegram or production deployment.

## Tests

Run with Node.js 20:

```sh
node --test tests/test_kings_trigger_ui.mjs
```

The CI workflow runs these tests alongside the existing governance and task-state tests.

## Manual acceptance

1. Test at narrow mobile and desktop widths.
2. Empty title/brief must show validation feedback.
3. Preparing one task creates exactly one stable ID and queued state.
4. Checkpoint cannot be generated without a task.
5. NEXT STEP is unavailable until a checkpoint exists.
6. NEXT STEP contains the same task ID, latest checkpoint and next step.
7. Copy actions expose the correct workflow brief and NEXT STEP text.
8. Clear resets the in-tab draft.
9. Refresh confirms the draft was not persisted.
10. No network request, secret prompt or background execution occurs.
