# 2026-12-08 — Receiver template interpolation defect

Found during pre-canary review of `scripts/rollout_worker_receivers.py` and `.github/templates/os-ai-worker-receiver.yml`: the template stores escaped GitHub Actions expressions to protect the control-plane workflow, but the rollout copied those backslashes verbatim into target receiver workflow files. A fork receiver would therefore risk invalid/non-interpolating workflow YAML.

Fix proposed in PR: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/504
Branch: `fix/receiver-template-github-expressions-20261208`

The rollout now renders escaped expressions into standard `${{ ... }}` syntax before validation and installation, and rejects any remaining escaped expression. This is a prerequisite fix before any canary or fleet-wide receiver rollout. No fork was modified and no rollout was dispatched during discovery.

Validation: GitHub Actions pending. Local execution NOT TESTED in this connector-only session.
