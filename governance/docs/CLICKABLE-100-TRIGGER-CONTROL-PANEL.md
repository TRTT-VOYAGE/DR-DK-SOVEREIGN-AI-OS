> **RETIRED — 2026-12-10.** This former 100-choice panel is historical/read-only and is no longer manually dispatchable. The current canonical scope is T-1 through T-50; use the 50-trigger board and OS-AI execution worker instead.

# 👑💎 DR-DK Clickable 100-Trigger Control Panel

## Run a trigger
1. Open the repository Actions tab.
2. Select DR-DK — Clickable 100-Trigger Control Panel.
3. Click Run workflow.
4. Choose the exact owner-defined ID, e.g. DK-TRIGGER-001-MASTER-WAKE.
5. Select I_CONFIRM_READ_ONLY_ROUTING.
6. Click Run workflow and inspect the Summary and JSON receipt.

## Canonical trigger contracts
All 100 option values exactly match the owner's DK-TRIGGER-001 through DK-TRIGGER-100 names. Every entry defines its task name, operation, input fields, output fields, permission, test contract and execution mode. A parity test ensures the workflow selector and catalogue remain identical.

## Current implementation boundary
This release is a read-only contract router. A successful run returns ROUTED_NOT_EXECUTED, not PASS for the underlying business task. It validates the selected ID, records requester, UTC timestamp, repository, run ID and evidence, and publishes a receipt. It does not yet execute the domain operation for all 100 triggers, wake a ChatGPT conversation, mutate repositories, dispatch cross-repository work, merge, deploy, publish or access secrets.

The initial capability is intentionally safe: contents:read, manual dispatch only, no push-triggered recursion, a bounded job timeout and per-trigger concurrency grouping. Destructive changes, deployment and merge remain outside this workflow and require separate implementation, tests and explicit owner approval.

## Local validation
    python -m unittest discover -s tests -p 'test_dk_trigger_catalog.py' -v
    python scripts/dk_trigger_catalog.py --list


## Mobile trigger board

Open [the One-Tap Trigger Board](../apps/dk-command-dashboard/triggers.html) from a phone or desktop. It loads the canonical 100-trigger registry from `main`, displays the live implemented/planned split, supports search and status filtering, and routes implemented IDs 001–007 to the bounded execution-worker workflow form. Planned IDs 008–100 route to the read-only contract router. The board does not dispatch workflows itself and never claims a click is execution: GitHub requires the owner to inspect the workflow form and press **Run workflow**. The task-intake link opens the existing Sovereign Trigger workflow so the owner can write their own prompt.

**One-tap limitation:** a static GitHub Pages page cannot securely call GitHub's workflow-dispatch API without an authenticated server-side bridge. Direct one-click dispatch and automatic ChatGPT wake-up remain NOT VERIFIED. Do not put a GitHub token in browser code.
