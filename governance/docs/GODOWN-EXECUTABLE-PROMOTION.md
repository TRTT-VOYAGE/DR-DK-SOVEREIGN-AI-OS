# Godown → OS-AI: Executable per-resource promotion

**Status:** transfer worker implemented; no resource currently approved or transferred.

## What this does

A manual GitHub Actions workflow can transfer one resource per run. It reads only the transfer approvals manifest, validates the exact repository ID, source commit, per-file blob SHAs, explicit file allowlist, five review gates and an Owner approval receipt, then fetches the listed files. It commits the files first, writes a receipt containing that transfer commit SHA and exact destination paths into the same PR, then opens the feature-branch PR. The manifest on main changes to TRANSFERRED only if the Owner merges that PR.

This is a real file-transfer worker, not a dashboard or simulated adapter. It does not clone, build, install, execute or mirror source repositories.

## Approval contract

A candidate must have decision APPROVED and transfer_status NOT_TRANSFERRED; an exact source commit SHA; exact blob SHA for every file; PASS for license, provenance, dependencies, security/privacy and duplicate/destination reviews; explicit approval by ABU TAHER linked to an approval PR and timestamp; and a file allowlist including LICENSE/COPYING plus any required NOTICE. Destination paths are confined to promoted/godown/<repo-name>/.

Before fetching files, the worker verifies the live GitHub repository ID, canonical owner/name, default branch, archived state and fork status against the registered candidate. API redirects are rejected. The worker blocks path traversal, symlinks, directories, binary/non-UTF-8 files, oversized files, duplicate destinations, secret-like filenames, .git, .github, node_modules and overwrites. Per-run limits: 50 files, 1 MB/file, 5 MB total.

## Required repository configuration

1. Configure the godown-promotion-approval GitHub Environment with Abu Taher as a required reviewer. The workflow references this environment; GitHub environment protection must be configured in repository settings for reviewer enforcement.
2. Add an OS-AI Actions secret named GODOWN_READ_TOKEN, using a fine-grained token restricted to the exact approved source repositories with Contents: read. Do not paste the token into chat.
3. Keep the workflow built-in token limited to this destination repository with Contents and Pull Requests write; it is used only to push the promotion branch and open a PR.
4. Add approvals and exact file pins to the manifest through a separately reviewed PR. Never bulk-approve all 30 candidates.

## Current gate state

All 30 entries are HOLD / NOT_TRANSFERRED, with no source commit pins, no file allowlists, no review PASS states and no Owner approvals. Therefore the workflow currently fails closed for every resource. This is intentional: the existing audit does not establish legal, security, dependency or source-file clearance.

## Validation

Run:
python -m unittest discover -s tests -p 'test_godown_resource_transfer.py' -v
python -m unittest discover -s tests -p 'test_godown_transfer_receipts.py' -v
python scripts/promote_godown_resource.py --help

GitHub Actions runs worker and receipt tests on PRs touching the worker, receipt writer, manifest, workflow or documentation. Live source API access and an actual transfer remain NOT TESTED until a specific candidate is cleared and the required secret/environment configuration exists.
