# Contributor Onboarding — Governed GitOps Workflow

![DR-DK SOVEREIGN AI OS — Governed Workflow Flowchart](https://raw.githubusercontent.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/main/Flow.jpeg)

**Canonical artwork:** [Flow.jpeg](https://raw.githubusercontent.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/main/Flow.jpeg)

## Start with the authority boundary

- The human Owner defines priorities, authorizes scoped work, reviews pull requests and retains merge authority.
- AI contributors may inspect, plan, implement within the approved scope, test, document and prepare pull requests.
- GitHub provides inspectable branches, commits, pull requests, workflow runs and review history.
- A diagram, README or open pull request does not prove that a runtime, integration or deployment is active.

## Before changing a repository

1. Read the repository's `AGENTS.md`, TheRules and applicable security/architecture guidance.
2. Confirm the repository, default branch, requested outcome and exact allowed scope.
3. Inspect existing implementation, open pull requests, workflows, licences and dependencies.
4. Define acceptance criteria and a verification plan before editing.
5. Obtain explicit Owner authorization for the scoped write operation.

## Delivery checklist

1. Create a focused feature branch; never write directly to the default branch.
2. Make the smallest coherent additive change and preserve existing history.
3. Run relevant tests and checks; record commands and actual outcomes.
4. Inspect the complete diff and fetch changed files back from GitHub.
5. Open one focused pull request with changed paths, commit SHA, evidence, risks and untested areas.
6. Wait for Owner review and merge.
7. After Owner merge, verify the resulting base-branch commit and report the final state.

## Evidence vocabulary

| Status | Meaning |
|---|---|
| PASS | The named check ran and evidence was inspected. |
| FAIL | The named check ran and failed. |
| NOT TESTED | The check was not run. |
| NOT VERIFIED | Reliable evidence is unavailable or insufficient. |
| BLOCKED | A specific dependency or permission prevents progress. |
| TODO | Work remains. |
| WAITING FOR OWNER | An Owner decision or approval is required. |

## Prohibited without separate authorization

No self-approval, merge, force-push, branch deletion, release, production deployment, live publication, secret mutation, permission/security change, billing commitment or destructive operation.

## Handoff format

Every delivery report should identify the repository, branch, commit SHA, changed files, pull request, checks actually run, read-back result, untested areas, blockers and exact next Owner action.

---

**HUMAN LEADS. AI ASSISTS. GITHUB PROVES.**
