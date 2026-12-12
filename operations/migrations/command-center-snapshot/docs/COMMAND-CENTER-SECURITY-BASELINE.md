# Command Center Security Baseline

- **Project:** DR-TRTT-OPS-001
- **Repository:** `TRTT-VOYAGE/trttvoyage-diamond-king-chatgpt-6`
- **Assessment date:** 2026-11-29
- **Status:** Hardening plan documented; repository-level security settings are not yet fully enforced.
- **Scope:** This document applies to the Command Center only. Product repositories retain their own security boundaries.

## Security objective

Reduce unauthorized access, accidental disclosure, workflow compromise and unauthorized changes. No repository setting can guarantee that source code will never be copied. Public content may already have been cloned or cached; changing visibility does not revoke existing copies.

## Verified baseline

Read-only GitHub inspection returned:

| Control | Observed state | Meaning |
|---|---|---|
| Repository visibility | `public` | Anyone can read and clone visible source. |
| Forking | `allow_forking: true` | Public users may create forks. |
| Default branch | `main` | Current default branch. |
| Main branch protection | `protected: false` | No branch protection was reported by the branch endpoint. |
| GitHub Pages | `has_pages: false` | No Pages site is configured on this repository in the returned metadata. |
| CodeQL workflow | Present | JavaScript/TypeScript security analysis is configured; latest run status must be checked per change. |
| Dependabot | Present | Weekly GitHub Actions dependency update configuration exists. |
| Secret scanning / push protection | NOT VERIFIED | The available read-only connector did not establish whether these controls are enabled. |
| Actions repository policy | NOT VERIFIED | The available connector did not expose a successful read of the Actions policy endpoint. |
| Collaborator/team access | NOT VERIFIED | Do not infer the full access list from the integration identity's repository permissions. |

## Recommended target configuration

### 1. Repository visibility and public/private separation

- Recommended target for this Command Center: **Private**, because it contains internal operating instructions, project memory and system architecture.
- Keep customer-facing website, public tools, public documentation and public release artifacts in their designated public product repositories.
- Before changing visibility, confirm the repository has no public distribution dependency, external automation, public contribution flow or integration that requires anonymous read access.
- Do not move or duplicate private content into public repositories.
- A Private setting does not prevent authorized collaborators from copying or retaining clones.

### 2. Access control

In GitHub repository **Settings → Collaborators and teams**:
- Review every direct collaborator and team grant.
- Remove only access that the Owner explicitly identifies as unauthorized; do not remove legitimate collaborators automatically.
- Grant the minimum role required. Avoid broad Admin/Maintain grants.
- Keep organization/account ownership and recovery under the Owner's control.
- Require strong account authentication (passkey or security key where available, otherwise authenticator-based 2FA); protect recovery codes offline and never commit them.

### 3. Protect `main`

In **Settings → Branches** or **Rules → Rulesets**, configure a ruleset targeting `main`:
- Require pull requests before merging.
- Require at least one approval where practical.
- Dismiss stale approvals when new commits are pushed.
- Require the relevant CodeQL and repository validation checks after their exact check names are confirmed.
- Require conversation resolution.
- Block force pushes and branch deletion.
- Restrict direct pushes to explicitly authorized maintainers.
- Do not bypass rules for automation or the Owner's routine workflow.

Do not require a check by a guessed name. First confirm the check actually reports on the target branch and PRs.

### 4. Secrets and sensitive data

In **Settings → Code security and analysis**:
- Enable secret scanning and push protection if available for the repository/account plan.
- Enable Dependabot alerts and security updates where available.
- Keep tokens, credentials, private contact details, recovery material and personal records out of Git history, issues, PRs and workflow logs.
- If a credential is ever exposed, revoke/rotate it at the issuing service immediately. Deleting the text from a commit does not invalidate the credential.
- Never print or copy secret values during an audit.

### 5. GitHub Actions hardening

- Keep workflow permissions least-privilege; use read-only defaults and grant write permissions only to the job that needs them.
- Keep `persist-credentials: false` on checkout steps that do not need authenticated Git operations.
- Pin third-party actions to verified full commit SHAs and document the corresponding release tag.
- Keep workflow triggers narrow; do not introduce `pull_request_target` with untrusted checkout/code execution.
- Validate and constrain all workflow inputs; never interpolate untrusted input directly into shell source.
- Use environment protection and required reviewers for any future deployment job.
- Do not add a PAT or long-lived credential merely to bypass a missing permission.

### 6. Monitoring and recovery

- Review Dependabot and CodeQL alerts after each material change.
- Review workflow runs and unexpected permission changes.
- Preserve append-only project memory and recovery notes without recording secrets.
- Periodically verify that a known-good clone can be restored and that repository ownership/recovery remains available to the Owner.

## Actions Diamond King can perform in this chat

- Inspect public repository metadata and files exposed by the connected GitHub integration.
- Prepare reviewed documentation and workflow changes on a feature branch.
- Read back changes and create a PR with evidence.

## Actions not confirmed available through the connected GitHub interface

The current connector exposes repository reads and file/PR operations, but no repository-settings mutation action was available in this session. Therefore it cannot directly switch visibility, disable forking, change collaborator grants, enable branch protection, or toggle secret-scanning settings here. Do not claim those settings have been changed.

## Owner-side settings checklist

1. Open the repository **Settings → General → Danger Zone → Change visibility** and set Private only after checking external dependencies.
2. Open **Settings → Branches / Rulesets** and add the `main` protections listed above.
3. Open **Settings → Code security and analysis** and enable available secret scanning, push protection and Dependabot security features.
4. Review **Settings → Collaborators and teams** and account-level 2FA/recovery.
5. Re-check repository metadata and branch protection after saving; record evidence without exposing secrets.

## Verification vocabulary

- **PASS:** exact setting or check was observed after configuration.
- **NOT VERIFIED:** the connector could not read or confirm the setting.
- **NOT TESTED:** no functional test was performed.
- **BLOCKED:** the connected tool does not expose the required settings mutation or read operation.

**No security setting is considered enabled merely because it is recommended here.**
