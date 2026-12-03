# 👑💎 DR-DK Clickable 100-Trigger Control Panel

## How to click a trigger
1. Open the repository's Actions tab.
2. Select **DR-DK — Clickable 100-Trigger Control Panel**.
3. Click **Run workflow**.
4. Choose one value from TRIGGER-001 through TRIGGER-100.
5. Select I_CONFIRM_READ_ONLY_ROUTING.
6. Click the green **Run workflow** button.
7. Open the run and inspect its Summary and logs for the trigger receipt.

## What this release does
- Presents 100 individually selectable trigger IDs in GitHub Actions.
- Maps every ID to a unique task definition based on the 100-trigger architecture.
- Validates the catalogue and emits a JSON receipt containing trigger ID, task, requester, UTC timestamp, repository, run ID, result and evidence.
- Uses contents: read, manual dispatch only, a five-minute timeout and per-trigger concurrency control.
- Does not listen to push events, preventing this workflow from recursively triggering itself.

## Important execution boundary
**This is a clickable trigger router and audit receipt, not an always-on AI agent.** GitHub Actions does not wake a ChatGPT conversation or run the task implementation automatically. The selected task is routed and recorded as ROUTED; actual task execution requires a separately configured and verified agent bridge.

This initial release is read-only. It does not write to other repositories, create branches, open PRs, merge, deploy, publish, or access secrets. High-impact actions must be implemented as separately reviewed capabilities with explicit approval gates.

## Local validation
```sh
python -m unittest discover -s tests -p 'test_dk_trigger_catalog.py' -v
python scripts/dk_trigger_catalog.py --list
```
