# DR-DK Central Command Router — v1

## Purpose
Provide one governed entry point for validating a repository task against the Sovereign OS registry. Version 1 is policy-only: it does not call GitHub APIs, dispatch workflows in target repositories, create branches, write files, read secrets, publish content or deploy software.

## Inputs
- Exact canonical repository name (owner/name).
- Task: inspect or dry_run.
- Registry: registry/repositories.json.

## Routing rules
1. Reject any task outside the safe task set.
2. Require every global destructive/high-impact gate to exist and be explicitly false.
3. Require exactly one matching repository registry record.
4. Require the task in that record's allowed_operations.
5. Return a JSON decision marked DRY_RUN_ONLY and explicitly report that no target access or write occurred.
6. Runtime-disabled or discovery-only repositories remain disabled. Successful validation is not enrollment or remote inspection.

## Local verification
```bash
python -m unittest discover -s tests -v
python scripts/sovereign_router.py --repository TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS --task dry_run
```

## GitHub Actions
The manual workflow accepts only the two safe tasks and an exact repository name. It has read-only repository permissions and runs the policy validator in this repository. It does not use a PAT, repository secret, cross-repository dispatch or external service.

## Exit criteria for a future adapter
A separate stage must add a versioned capability contract, explicit enrollment, target permission verification, least-privilege adapter, negative tests and audit evidence. PR-only changes remain the maximum initial write capability. Live publishing, Telegram distribution, production deployment, DNS/security changes and destructive operations remain owner-approval gated.
