# 251-fork OS-AI worker receiver rollout preparation

Date: 2026-12-08
Control plane: TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS
PR branch: feat/green-merger-owner-gate-dispatcher-20261208

## Live inventory evidence
- GitHub repository search returned 251 repositories matching `user:TRTT-VOYAGE fork:true`.
- All 251 search results identify owner `TRTT-VOYAGE`.
- All 251 search results report admin and push permissions.
- Visibility: 247 public, 4 private.
- One repository has size 0 and may not have a default branch; rollout script will report and skip empty/no-default-branch repositories.
- Separate search returned 13 non-fork repositories. These are not included in the 251-fork rollout.

## Rollout implementation
- Adds a reusable receiver template, a manual Owner-only rollout workflow, a standard-library Python REST client, and a separate Owner-only command dispatcher for already-installed receivers.
- The rollout discovers owned repositories dynamically through the authenticated `/user/repos?affiliation=owner` endpoint, filters to active forks owned by TRTT-VOYAGE with admin permission, and supports all-forks or single-repository canary mode.
- It opens a feature branch and PR in each eligible fork. It never writes to a default branch, approves, enables auto-merge, or merges.
- Existing receiver files are skipped. Existing rollout branches are reported rather than overwritten. The command dispatcher checks that the receiver file exists before sending an event.
- The receiver accepts only sender `TRTT-VOYAGE`, validates a bounded command slug, note length, and expected origin, writes a JSON receipt, and opens a receipt PR. It explicitly does not execute the command.
- No arbitrary command is run on any target repository.

## Required token permissions
The Owner-configured `OS_AI_FLEET_TOKEN` must be able to list owned repositories and create refs, repository contents, and pull requests in the selected forks. Token value is never read or logged by this conversation.

## Verification
- Static/unit tests: PASS in Green Merger Actions run #48047058156 on code commit 9850d66bb4e2a6fb6b618c0695d055126bfe2882; 420 tests ran, 1 skipped, 0 failures. Changed-file guard scanned 13 tracked paths and passed.
- Live rollout across forks: NOT TESTED; workflow is in open PR #498 and becomes manually runnable after Owner review and merge. Inventory found 251 owned forks (247 public, 4 private), all with admin/push permission in GitHub search; one fork is empty and will be skipped.
- Receiver workflow execution: NOT TESTED; target PRs must first be reviewed/merged. GitHub Actions must be enabled in each target and the setting allowing Actions to create pull requests must be enabled for GITHUB_TOKEN-based PR creation.
- Auto-merge: intentionally not configured; Owner approval remains required. The dispatch workflow records a receipt only; it does not execute the command. The fleet dispatcher skips repositories where the receiver file is not yet installed; HTTP 204 proves acceptance only, not completion.
