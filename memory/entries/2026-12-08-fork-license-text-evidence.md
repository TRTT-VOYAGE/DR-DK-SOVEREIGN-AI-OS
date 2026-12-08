# 2026-12-08 — Fork licence text evidence enhancement

Owner directive: Continue applying the TRTT Voyage GitHub Usage Policy to owned forks. The policy's review PR #2 is now merged; the policy document's status field still says it was submitted for review and Owner approval, so this record does not infer a separate legal or security certification.
Policy source: https://github.com/TRTT-VOYAGE/The-Rules/blob/main/TRTT-VOYAGE-GITHUB-USAGE-POLICY.md

## Contribution
PR: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/503
Branch: `feat/fork-license-text-evidence-20261208`
Head: `dbf3e4cf10dffffc50b6c1d9ddb2d5635d47a8ee`
Repository: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS

The fork health worker now records each root LICENSE/LICENSE.md/LICENSE.txt/COPYING file's relative path, SHA-256 digest, byte size, and explicit SPDX-License-Identifier declarations. When both upstream SPDX metadata and a fork declaration exist, it reports whether they match and raises a mismatch warning; absent evidence remains unknown rather than being guessed. This is evidence collection only—not a legal compatibility decision, vulnerability scan, or permission to modify a fork's licence.

## Verification
- GitHub Actions: 8/8 workflows PASS on PR head `dbf3e4cf10dffffc50b6c1d9ddb2d5635d47a8ee`.
- Repository Auditor Tests: PASS; `unit-tests` job completed successfully.
- DR-DK Regression Test Runner: PASS; `regression-tests` job completed successfully.
- Independent Code Review Gate: PASS.
- Changed worker, test and memory files read back from GitHub.
- Local execution: NOT TESTED in this connector-only session.
- No fork repository or default branch was modified.
- Fleet rollout and actual per-fork licence review: NOT TESTED.

## Next task
Run a single owned-fork receiver installation and health-report canary after verifying the rollout workflow's token permissions and resulting PR; do not expand fleet-wide until the canary is read back and reviewed.
