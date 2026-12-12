# T-2 — Nine-Repository Main-Branch Protection Drift Monitor

**Date:** 2026-12-08  
**Status:** Implemented as a read-only monitor; live scheduled/dispatch execution requires owner-side Actions setup.

## Scope and safety

The monitor covers exactly the nine canonical repositories in the OS-AI owner map and only their `main` branch metadata. Its network client has a fixed repository allowlist and constructs only HTTP GET requests for:
- Repository metadata
- `branches/main`
- Repository rulesets and individual ruleset details returned by the allowlisted rulesets endpoint

It does not read repository file contents, create or update rulesets, change branch protection, write repository settings, access secrets through API, merge, publish, deploy, or delete. A token may be supplied through the environment variable `NINE_REPO_READ_TOKEN`; it is never printed and is not embedded in URLs.

## Baseline observation — 2026-12-08

The machine-readable observation is `config/branch-protection/nine-repository-baseline.json`. It records the observed visibility, default branch, main SHA (informational only), protected flag, required-check enforcement/contexts, and ruleset state.

- Publishing Website: `protected=true`; one active ruleset named `TRTT Main Protection` applies to `main`, but its required status-check list is empty and strict status checks are false.
- OS-AI, Command Center, Learning Journey, SaaS, Founder, Godown, Private Vault, Backup: branch metadata reported `protected=false`; required-check enforcement was `off` and contexts empty.
- Public repository rulesets were observable. The rulesets endpoint returned HTTP 403 for the three private repositories (Godown, Private Vault, Backup) with the GitHub plan message. These are recorded as `unavailable`, never as an empty ruleset list.
- The baseline is observational. It does not declare that current settings are desired or compliant, and it does not prescribe a protection policy.

## Drift semantics

- `MATCH`: all comparable fields match the captured observation.
- `DRIFT`: repository visibility/default branch/archive state, branch protection flag, required-check enforcement/contexts, or observable ruleset inventory/details changed.
- `UNKNOWN`: the API denied or omitted required metadata, or a rulesets endpoint was unavailable. Unknown is never coerced to false/empty.
- Main commit SHA is reported for traceability but excluded from drift comparison, so ordinary code commits do not create protection drift.

Overall result is `DRIFT_DETECTED`, `PARTIAL_UNKNOWN`, or `NO_DRIFT`.

## Running

Offline validation and tests (no credentials or network required):

```bash
python -m py_compile scripts/nine_repository_branch_protection_drift.py
python scripts/nine_repository_branch_protection_drift.py --validate-baseline
python -m unittest tests.test_nine_repository_branch_protection_drift -v
```

Live scan:

```bash
NINE_REPO_READ_TOKEN=<owner-configured-read-only-token> python scripts/nine_repository_branch_protection_drift.py --live --format markdown
```

The optional token should be a fine-grained, read-only credential restricted to the nine repositories, with metadata read access and administration read access where GitHub supports it. Configure it as the repository Actions secret `NINE_REPO_READ_TOKEN`; never paste it into chat or commit it. Without the secret, public repositories may still be observable while private repository metadata can return 403/404 and will be reported as UNKNOWN. Even with a token, private rulesets may remain unavailable under the current GitHub plan; the monitor preserves that limitation.

## GitHub Actions

- Pull requests run offline compilation, baseline validation and unit tests.
- `workflow_dispatch` runs the live GET-only scan and appends the Markdown report to the Actions job summary.
- The workflow has `contents: read` permission only. No settings mutation or auto-merge step exists.
- A live Actions run is not claimed until an owner dispatches it after this workflow is available on the default branch and configures the optional read-only secret.

## Current run status

- PR Actions on code/test head `fc0d363928c605af15f7d40c2efe6177432b403b`: dedicated workflow run 48124750337 completed SUCCESS; 14 unit tests ran with 0 failures; baseline validation and Python compilation passed.
- Full PR check set on that verified code/test head: 18 SUCCESS, 4 SKIPPED, 0 FAIL, 0 pending. The subsequent memory-only append does not change monitor code; checks are re-running on the final PR head.
- Live runtime integration: NOT TESTED in this PR; the manual dispatch job is intentionally skipped on pull_request events.
- Repository settings changed: NO.
- Merge/deployment/publication: NOT PERFORMED.
