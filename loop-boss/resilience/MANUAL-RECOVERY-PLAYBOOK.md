# Four-Pillar Manual Recovery Playbook

This playbook enumerates the bounded recovery choices for the K4 design:

- Six alternate routes, one for each possible single-link failure.
- Four routes that exclude each unavailable pillar.
- Every failure preserves history and marks the affected item degraded.
- Resume requires a fresh task/repository/branch/head/evidence checkpoint and Owner authorization.

The playbook does not execute routing, failover or recovery. It is an offline, deterministic decision aid.

Run from the repository root:

```sh
python loop-boss/resilience/validate_recovery_playbook.py
python -m unittest loop-boss/tests/test_recovery_playbook.py -v
```
