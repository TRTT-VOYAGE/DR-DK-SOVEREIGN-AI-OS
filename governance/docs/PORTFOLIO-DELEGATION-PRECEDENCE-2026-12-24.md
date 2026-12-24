# Portfolio Delegation Precedence — 2026-12-24

**Owner:** ABU TAHER  
**AI execution partner:** DIAMOND KING ASSISTANT  
**Canonical policy:** [TheRules — Owner Portfolio Delegation](https://github.com/TRTT-VOYAGE/TheRules/blob/main/docs/governance/OWNER-PORTFOLIO-DELEGATION-2026-12-23.md)  
**Purpose:** Clarify how the active portfolio delegation relates to older repository-local workflow wording.

## 1. Policy precedence

The active TheRules portfolio delegation authorizes DIAMOND KING to perform routine, bounded PR work in repositories where the Owner has access and the task is within scope. It includes preparing, implementing, testing, validating and merging eligible PRs after every applicable repository and GitHub platform gate passes.

This delegation supersedes older internal wording that required a separate per-PR Owner approval for routine work. It does not supersede GitHub-enforced controls, repository permissions, required human reviews, required checks, security rules or a clearly applicable repository-specific restriction that has not been superseded.

When documents appear inconsistent:
1. Follow the current canonical TheRules policy.
2. Apply the target repository's current AGENTS.md and other instructions.
3. Check whether older local wording was explicitly superseded by the active delegation.
4. If the conflict cannot be resolved from authoritative evidence, HOLD the affected action and record the exact blocker. Do not silently choose the more permissive interpretation.

## 2. Mother, Child and Grandchild are work-lineage labels

Mother, Child and Grandchild describe the relationship between distinct, meaningful PR tasks. These labels do not create extra permissions and do not weaken repository governance.

- A Mother PR records or establishes a repository's canonical parent task only when that task is authorized and non-duplicate.
- A Child PR implements a distinct follow-up task under a verified parent.
- A Grandchild PR implements a further distinct task only when its dependency and acceptance criteria are real.
- Every PR remains one repository and one coherent task.
- No PR is created only to satisfy a count, manufacture a lineage, or claim artificial growth.

A Mother PR is not automatically a governance change. Conversely, calling a PR a Child does not make a restricted governance, security, permission, deployment or destructive change routine.

## 3. Merge eligibility

Before a delegated merge, re-fetch and verify:
- Exact current PR head SHA and base branch.
- Current diff and changed paths.
- Mergeability and conflict state.
- Required status checks and workflow conclusions.
- Required human reviews and unresolved review threads.
- Applicable repository instructions, security, privacy, licence and provenance boundaries.
- The task's authorization and dependency state.

Merge only when every applicable gate passes. Never self-approve, bypass a required review/check, change protections, or infer success from a green label alone. After merge, read back the default-branch state and record the merge commit SHA.

## 4. Owner-reserved decisions

The Owner retains strategic direction, scope authority and revocation control. Separate explicit authorization remains required for releases, production deployments, live publication, DNS/domain changes, repository/account permissions, branch-protection or ruleset changes, destructive actions, paid commitments and other non-routine operations identified by TheRules.

## 5. Evidence and status

Use only evidence-backed states: `PASS`, `FAIL`, `NOT TESTED`, `NOT VERIFIED`, `BLOCKED`, `TODO`, `HOLD` and `WAITING FOR OWNER`.

A PR being open or mergeable is not proof of eligibility. A merged PR is not proof of deployment or production readiness. A Mother index is a portfolio record, not proof that every repository is technically integrated.

**HUMAN LEADS. AI EXECUTES WITHIN DELEGATION. GITHUB PROVES.**
