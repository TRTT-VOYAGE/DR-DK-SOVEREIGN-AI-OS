# Security Baseline

## Scope

This is a governance checklist for the DR-DK SOVEREIGN AI OS control plane. It is not a security certification and does not prove connected repositories or services are secure.

## Required engineering controls

- Use exact repository owner/name and immutable repository ID before any cross-repository action.
- Apply least-privilege workflow permissions; use read-only permissions unless a narrowly scoped write is required.
- Use feature branches and pull requests; do not write directly to the default branch.
- Pin third-party GitHub Actions to verified commit SHAs and review updates before adoption.
- Keep tokens, keys, passwords, personal records and recovery codes out of Git, logs, artifacts and public issues.
- Validate untrusted inputs; do not execute arbitrary issue/comment content as shell commands.
- Review dependency changes, generated files, external URLs and downloaded artifacts.
- Run relevant tests and security checks on pull requests; report missing checks as NOT TESTED.
- Keep public and private repository data flows separate. Do not copy private vault or ideas-godown content into public repositories.

## Owner-side GitHub controls

Verify branch protection/rulesets, required status checks, required review, CODEOWNERS enforcement, force-push/deletion restrictions, secret scanning, push protection, Dependabot alerts/security updates, 2FA/passkeys and collaborator access. These settings are NOT VERIFIED by this document and must not be described as enabled without live evidence.

## Incident handling

If a credential is exposed, revoke/rotate it at the issuing service, inspect relevant logs, identify affected commits/artifacts, and document remediation without copying the secret into an issue. Report suspected vulnerabilities privately through the channel in SECURITY.md.

## Current verification boundary

The presence of this document does not prove that secret scanning, branch protections, runtime integrations, historical secret scans or disaster recovery are active. Each requires separate evidence.
