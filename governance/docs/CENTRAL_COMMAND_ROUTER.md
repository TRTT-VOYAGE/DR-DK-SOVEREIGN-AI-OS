# DR-DK Contract-Aware Central Router — v2

## Supported operations

- `dry_run`: validates the registry and global safety gates only. It does not contact the target repository.
- `inspect`: requires one exact registry record and exactly one matching capability contract. It then uses the read-only adapter for one unauthenticated public GitHub API request: `GET /repos/{owner}/{repo}`.

## Inspection boundary

The adapter returns only public repository metadata (canonical name, repository ID, default branch, visibility and archived state). It does not read repository contents, issues, pull requests, Actions, secrets or private metadata. It sends no authorization header and exposes no write method.

The matching contract must:
- use schema version 1 and project code `DR-TRTT-OPS-001`;
- match the exact canonical owner/name in the registry;
- explicitly allow `inspect_metadata` and GET only;
- keep runtime disabled and every safety gate false;
- have a valid provisional/read-only contract status.

A contract with `enrollment_status: not_enrolled` can authorize this narrow public-metadata check only. This is not enrollment and does not grant source access or write access.

## GitHub Actions

The manual workflow accepts exact repository name and task. Pull-request runs execute all unit tests. A manually dispatched `inspect` performs a public metadata GET; `dry_run` remains local policy validation. Workflow permissions are `contents: read`. No PAT, repository secret, cross-repository dispatch, target write, publish or deploy action is used.

## Safety and next gates

Runtime remains disabled. No repo is enrolled by a successful inspection. Before any broader capability: verify owner/provenance, license, permissions, workflows, dependencies and security, then obtain explicit owner approval for enrollment. PR-only changes, live publishing, Telegram distribution, production deployment, DNS/security changes and destructive operations remain separate approval-gated actions.

## Local verification

```bash
python -m unittest discover -s tests -v
python scripts/sovereign_router.py --repository TRTT-VOYAGE/trttvoyage-diamond-king-chatgpt-6 --task dry_run
python scripts/sovereign_router.py --repository TRTT-VOYAGE/trttvoyage-diamond-king-chatgpt-6 --task inspect
```
