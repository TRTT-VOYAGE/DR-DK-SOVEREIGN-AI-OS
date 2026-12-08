# 2026-12-08 — Fork licence text evidence enhancement

Owner directive: Continue applying the TRTT Voyage GitHub Usage Policy to owned forks.
Policy source: https://github.com/TRTT-VOYAGE/The-Rules/blob/main/TRTT-VOYAGE-GITHUB-USAGE-POLICY.md

## Contribution
PR: pending creation from branch `feat/fork-license-text-evidence-20261208`
Repository: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS

The fork health worker now records each root LICENSE/LICENSE.md/LICENSE.txt/COPYING file's relative path, SHA-256 digest, byte size, and explicit SPDX-License-Identifier declarations. When both upstream SPDX metadata and a fork declaration exist, it reports whether they match and raises a mismatch warning; absent evidence remains unknown rather than being guessed. This is evidence collection only—not a legal compatibility decision, vulnerability scan, or permission to modify a fork's licence.

## Verification
- Worker unit tests: pending CI on the PR head.
- GitHub Actions: pending.
- No fork repository or default branch was modified.
- Fleet rollout and actual per-fork licence review: NOT TESTED.

## Next task
Run a single owned-fork receiver installation and health-report canary after verifying the rollout workflow's token permissions and resulting PR; do not expand fleet-wide until the canary is read back and reviewed.
