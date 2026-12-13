undefined

## Automated GitOps & AI-Driven Workflow

**Repository role:** governed software factory and orchestration control plane. Product-specific CRM runtime belongs in ClientFlow; editorial production belongs in Publishing Website; this repository coordinates, verifies and prepares changes.

### Operating lifecycle
1. Inspect repository identity, default branch, open work, workflows, tests and current status.
2. Define a scoped change plan and map affected modules and dependencies.
3. Create a feature branch; do not write directly to the default branch.
4. Implement only the authorized scope and preserve source provenance.
5. Run relevant unit, integration, security and workflow checks where available.
6. Review the diff, read back changed files and record exact evidence.
7. Prepare one coherent pull request with risks, test outcomes and blockers.
8. Wait for Owner review and merge; verify the merged commit afterward.

### AI-OS input and output contract
- **Inputs:** Owner-authorized task, repository metadata, source files, dependency information, test commands and applicable governance rules.
- **Outputs:** inventory, scoped plan, change proposal, test/evidence report, PR and post-merge verification record.
- **Not implied:** repository-wide write permission, automatic merge, production deployment, secret access or live external integrations.

### Quality and evidence gates
Record each relevant capability as IMPLEMENTED, PARTIAL, PLANNED, NOT TESTED or BLOCKED. Report checks as PASS, FAIL, NOT TESTED, NOT VERIFIED or BLOCKED. A README or workflow definition is not proof of a working runtime. Include branch, commit SHA, changed paths, exact test commands/results, PR URL and remaining blockers.

### Owner approval boundary
The Owner retains merge, deployment, repository-setting, secret, destructive-operation and external-service approval. Never claim an operation succeeded without a verifiable GitHub or service result.
