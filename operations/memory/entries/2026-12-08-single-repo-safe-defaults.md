# 2026-12-08 — Fail-safe single-repository dispatcher defaults

## Change
Both Python entrypoints now default TARGET_SCOPE to SINGLE_REPO:
- scripts/dispatch_owned_forks.py
- scripts/rollout_worker_receivers.py

Both workflow_dispatch inputs already default to SINGLE_REPO. The runtime defaults now match the workflow defaults, preventing a missing environment variable from silently selecting the entire fleet.

## Tests
Added a unit test asserting both entrypoint constants equal SINGLE_REPO.

## Safety
- ALL_OWNED_FORKS remains an explicit operator-selected scope and is still blocked until every registry record is individually enrolled and reviewed.
- No dispatch event or receiver rollout was executed.
- Local tests NOT TESTED; GitHub Actions for the latest commit are running.
