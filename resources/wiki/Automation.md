# One-Prompt / Multi-Repository Automation

## Target
One authorized request may fan out scoped tasks to selected repositories; each repository performs only its assigned work and reports evidence to a central ledger.

## Required
Central task ID and schema; explicit repo allowlist; receiver workflows installed/enabled; least-privilege GitHub App/token; per-repo branches, tests and status callbacks; central aggregation of partial success and blockers.

## Security
Fork workflows may need manual enablement; fork secrets are not automatically available; GITHUB_TOKEN permissions are constrained. Never use an unrestricted credential as a shortcut.

**Status: NOT VERIFIED / NOT LIVE.** This documentation does not itself execute cross-repository work, merge PRs, or deploy.