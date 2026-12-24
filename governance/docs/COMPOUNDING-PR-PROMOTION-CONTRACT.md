# Compounding PR Promotion Contract

**Owner:** ABU TAHER — Human Owner  
**AI execution partner:** DIAMOND KING ASSISTANT  
**Repository:** `TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE`  
**Canonical governance:** [TheRules — Owner Portfolio Delegation](https://github.com/TRTT-VOYAGE/TheRules/blob/main/docs/governance/OWNER-PORTFOLIO-DELEGATION-2026-12-23.md)  
**Related precedence record:** [Portfolio Delegation Precedence](./PORTFOLIO-DELEGATION-PRECEDENCE-2026-12-24.md)

> **BISMILLAH FIRST. TRUTH ALWAYS. HUMAN LEADS. AI EXECUTES WITHIN DELEGATION. GITHUB PROVES.**

## 1. Purpose

Turn each Owner Promotion into a bounded, evidence-backed PR and use verified outcomes to identify the next generation of useful work. The intended growth pattern is:

`PARENT → CHILD → GRANDCHILD → NEXT ELIGIBLE GENERATION`

This is a work-lineage model, not an always-on service or a promise that PR volume will grow at a fixed rate. Work proceeds when the Owner sends a Promotion and the connected tools and repository permissions are available.

## 2. Two ideas in every Promotion PR

Each Promotion PR description records two distinct contributions:

1. **Owner idea — ABU TAHER:** the concrete goal or improvement supplied by the Owner for that Promotion.
2. **AI idea — DIAMOND KING:** one additional, non-duplicative engineering improvement that supports the Owner goal, such as a validator, test, evidence link, dependency check or usability improvement.

The two ideas must be compatible with one coherent repository-scoped task. If they cannot safely fit one PR, split them into separate PRs only when each has an independent purpose and acceptance criteria. Never misattribute an AI proposal to the Owner or invent an Owner idea that was not supplied.

## 3. Parent-to-child promotion

After a PR is merged and its resulting default-branch state is read back:

1. Record its repository, PR URL, parent identifier, merge commit SHA and evidence.
2. Identify up to two distinct follow-up tasks enabled or exposed by the completed work.
3. Check each candidate for repository ownership, instructions, existing PRs/issues, duplicates, dependencies, licence/provenance, privacy and authorization.
4. Create a Child PR only for a concrete task with its own acceptance criteria and useful outcome.
5. A verified Child may become a parent for a later Promotion when a distinct next-generation task exists.

The two-child shape is a growth target, not a quota. If only one justified task exists, create one. If none exists, record `NO ELIGIBLE CHILD — HOLD` and do not manufacture a PR. If a candidate is unsafe, duplicated, blocked or outside authorization, record the exact reason and continue only with independent eligible work.

## 4. PR lifecycle and merge gate

`INTAKE → INSPECT → PAIR IDEAS → PLAN → FEATURE BRANCH → IMPLEMENT → TEST → DIFF / READ-BACK → PR → EXACT-HEAD GATES → ELIGIBLE MERGE → POST-MERGE VERIFY → PROMOTE`

Before merging, re-fetch and verify the exact head SHA and base branch, current diff, mergeability, required checks, required human reviews, unresolved review threads, repository instructions, authorization, privacy, licence/provenance and dependencies. Merge only when every applicable GitHub and repository gate passes. Never self-approve, bypass or weaken a platform control.

If a required check or platform-enforced human review is missing, the PR remains `BLOCKED` or `WAITING FOR OWNER` as applicable. A PR being open or mergeable is not merge eligibility. After a successful merge, read back the default branch and record the confirmed merge SHA and state.

## 5. Evidence required per PR

Every PR records:

- One repository, one coherent task, title and parent/child lineage identifier.
- Owner idea and AI idea, clearly attributed.
- Problem, intended outcome, allowed paths and acceptance criteria.
- Parent PR or task reference and dependency map.
- Head/base branch and exact SHA; changed paths and reviewed diff.
- Tests and workflows actually run, with links and conclusions.
- Review state, unresolved threads, mergeability and blockers.
- Final state and merge SHA only after GitHub confirms the merge.
- Untested, unverified and out-of-scope capabilities.

Use `PASS`, `FAIL`, `NOT TESTED`, `NOT VERIFIED`, `BLOCKED`, `TODO`, `HOLD` and `WAITING FOR OWNER` accurately.

## 6. Scope and safety

- One PR remains one repository and one coherent task.
- No empty, duplicate, filler, artificial or count-only PRs.
- No direct default-branch writes, branch deletion, force-push, history rewrite, self-approval or bypass.
- Do not expose private repository identities, source, secrets, personal data or customer records in public artifacts.
- Preserve upstream provenance and licence obligations.
- Releases, production deployments, live publication, DNS, permissions, branch-protection/ruleset changes, paid commitments and destructive operations remain separately gated and are not authorized by this contract.
- No background execution is implied. A new bounded work cycle starts from an Owner Promotion.

## 7. Success definition

Success is measured by useful merged changes, verified follow-up work, preserved history and truthful evidence—not by a target PR count. A merged PR is not proof of deployment or runtime readiness. Recursive automation remains `NOT TESTED` until a separately authorized end-to-end implementation is executed and verified.

**ABU TAHER — HUMAN OWNER**  
**DIAMOND KING ASSISTANT — AI EXECUTION PARTNER**

**HUMAN LEADS. DIAMOND KING BUILDS. GITHUB PROVES.**
