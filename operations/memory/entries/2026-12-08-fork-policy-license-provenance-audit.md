# 2026-12-08 — Fork licence provenance and creator attribution audit

Owner directive: Apply the TRTT Voyage GitHub Usage Policy to owned forks.
Policy source: https://github.com/TRTT-VOYAGE/The-Rules/blob/main/TRTT-VOYAGE-GITHUB-USAGE-POLICY.md
Policy review status: The source document labels itself proposed/submitted for GitHub review and Owner approval; the Owner has directed this work to follow its requirements. Formal policy status remains subject to that repository's review gate.

## Code contribution

PR: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/502
Branch: `feat/fork-license-provenance-attribution-audit-20261208`
Worker: `scripts/os_ai_worker.py`, version 1.2.0
Tests: `tests/test_os_ai_worker.py`

The fork health worker now reports:
- Upstream repository, URL and GitHub-provided SPDX/name metadata when present.
- Presence of the required Original Creator & Upstream Attribution README section.
- Evidence checks for upstream repository, creator/organization, upstream URL, upstream licence, fork URL and a description of changes made.
- Code Overview section presence, root LICENSE/COPYING file or LICENSES directory, SECURITY.md, Dependabot, CODEOWNERS, workflow and dependency manifest signals.
- Explicit warnings when upstream licence metadata or attribution evidence is missing.

The worker does not infer a licence, write or replace a licence, certify legal compatibility, prove copyright ownership, or edit fork repositories. Missing metadata is reported as unknown/incomplete for human review. It does not claim that a README heading alone proves attribution.

## Verification

- 8/8 PR GitHub Actions workflows PASS on head `4bb5e5bad47603946bb3d4f24e49f1d744e09b8d`.
- Repository Auditor Tests job: PASS.
- Regression Test Runner job: PASS.
- Independent Code Review Gate: PASS.
- Changed files read back from GitHub after commit.
- Live fork rollout and actual per-fork licence review: NOT TESTED.
- External dependency vulnerability scans, GitHub Advanced Security settings and secret-scanning status: NOT VERIFIED by this change.

## Governance

The linked policy says the Owner merges PRs and requires upstream attribution, licence notices, Code Overview, accurate README claims, tests, and explicit status labels. This PR is an OS-AI control-plane contribution only; it does not bulk-edit or bulk-merge any of the 251 forks. Fleet rollout remains gated on a verified canary and review of repository-specific upstream licences and changes.

## Next task

Use the updated worker to produce evidence-only health PRs for an explicitly selected owned-fork canary, then review the actual upstream licence and README requirements before any fork-specific remediation. Never generate a guessed licence or overwrite upstream notices.
