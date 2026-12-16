# Owner-Governed Six-Step GitOps Execution Guide

**Repository:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`  
**Human Owner:** Abu Taher  
**Execution role:** ChatGPT / Diamond King — authorized AI worker  
**Status:** Proposed repository execution guide; Owner review required

> **HUMAN LEADS. AI ASSISTS. GITHUB PROVES.**

## 1. Purpose and relationship to existing architecture

This guide translates the Owner's six-step GitOps instruction into an execution checklist for work coordinated by DR-DK SOVEREIGN AI OS.

It supplements the existing [Automated GitOps & Headless AI Content Pipeline](DR-DK-GITOPS-AND-HEADLESS-CONTENT-PIPELINE.md), the [GitOps + Headless Master Blueprint v2](DR-DK-GITOPS-HEADLESS-MASTER-BLUEPRINT-V2.md), and the [Unified Operating Contract](DR-DK-UNIFIED-OPERATING-CONTRACT.md). It does not replace their security, provenance, repository-allowlist, idempotency, testing, evidence, or product-boundary requirements.

The companion canonical-policy proposal is [TheRules PR #207](https://github.com/TRTT-VOYAGE/TheRules/pull/207). That PR is awaiting Owner review; it is not represented here as merged or active on TheRules main. Until the Owner merges an approved canonical policy, the currently merged TheRules rules and this repository's existing protections remain authoritative.

## 2. Six-step execution sequence

`HUMAN IDEA → AI CODE → PULL REQUEST → OWNER REVIEW → OWNER-AUTHORIZED MERGE → SEPARATELY AUTHORIZED DEPLOYMENT`

### Step 1 — Human idea and authorized goal

**Accountable:** Abu Taher

Required input:
- The problem to solve and desired outcome.
- The target repository or permission to inspect and recommend the correct repository.
- Acceptance criteria or observable evidence of success.
- Any scope, privacy, cost, or compatibility constraints.

AI behavior:
- Do not invent a new goal or silently expand the Owner's request.
- Ask one focused question only if a missing decision blocks safe execution.
- Inspect repository identity, local instructions, relevant files, open PRs, branch state and existing implementation before proposing edits.
- Produce a bounded plan and identify risks/dependencies before write operations.

**Stop condition:** no implementation if the goal, repository, or authorization boundary is ambiguous.

### Step 2 — AI implementation, tests and documentation

**Responsible:** authorized AI worker

- Implement only the approved task and paths.
- Use one feature branch and one repository for the task.
- Add or update relevant tests for code changes; run repository-native checks where available.
- Update the relevant README or documentation when user-facing behavior, setup, architecture, or navigation changes. For a narrowly scoped policy document, update its relevant documentation index.
- Prepare a meaningful commit message.
- Never commit secrets, tokens, passwords, private keys, cookies, recovery codes, or customer/private personal data.
- Preserve provenance, licences, existing behavior and unrelated work.

**Evidence:** changed paths, commit SHA, exact test commands/results, skipped checks and read-back.

**Stop condition:** do not open a PR until the diff is scoped and the changed files have been read back from the feature branch.

### Step 3 — Focused pull request

**Responsible:** AI worker prepares; GitHub records

- Open a PR from the dedicated feature branch to the verified base branch.
- Include the repository name in the PR title.
- One PR must contain one coherent task in one repository. Split unrelated tasks or cross-repository work into separate PRs.
- Describe the problem, authorized scope, implementation, changed files, tests actually run, checks not run, risks, limitations and required Owner action.
- Include branch name, commit SHA and evidence links.
- Do not write directly to the default branch.

**Evidence:** PR URL, current PR state, base/head refs and head SHA.

**Stop condition:** a PR is a review proposal, not merge or deployment permission.

### Step 4 — Human Owner review (mandatory stop gate)

**Accountable:** Abu Taher

The Owner checks:
- Correctness and acceptance criteria.
- Compliance with TheRules and repository-specific instructions.
- Security, secrets, privacy, provenance and licence handling.
- Whether unrelated tasks or another repository's changes entered the PR.
- Whether test results and limitations are reported honestly.
- Whether the diff and read-back match the intended scope.

AI behavior:
- Explain evidence and respond to requested changes.
- Never self-approve, impersonate the Owner, infer approval from silence, or treat a green CI result as human approval.
- If changes are requested, revise the feature branch and return the PR for review.

**MANDATORY STOP:** without explicit Owner approval for the specific PR, Stage 5 is prohibited.

### Step 5 — Owner-authorized merge and GitHub verification

**Accountable:** Abu Taher or another explicitly authorized human

- The AI worker does not merge this PR.
- Do not bypass required review, branch protection, or required checks.
- Verify the relevant GitHub checks and review state before merge.
- After the Owner merges, inspect the merge commit and read back the changed paths from the base branch.
- Record the merge actor, timestamp, merge SHA, PR URL and observed check results.
- GitHub provides an auditable history; do not describe it as absolutely immutable.

**Evidence:** merged PR state, merge SHA, base-branch read-back and check results.

**Stop condition:** an open, approved, or mergeable PR is not proof of merge.

### Step 6 — Separately authorized deployment and live proof

**Accountable:** explicitly authorized deployer

Deployment is a separate protected action. Owner approval to merge does not automatically authorize production deployment, release, publication, DNS changes, billing, or external-service changes.

Only after explicit deployment authorization:
- Use the approved deployment workflow and least-privilege credentials.
- Verify the deployment result and actual live destination.
- Perform an appropriate post-deployment smoke/read-back check.
- Record the live URL, deployed commit/build identifier, deployment timestamp, merge proof and screenshot where useful and safe to publish.
- Update the relevant README with verified evidence only.

**Stop condition:** if deployment is not authorized, not available, or not verified, report `WAITING FOR OWNER`, `BLOCKED`, or `NOT VERIFIED` as appropriate. Never invent a live link or screenshot.

## 3. Strict prohibitions

| Prohibited | Required alternative |
|---|---|
| Direct push to default branch | Dedicated feature branch and PR |
| Merge without explicit Owner review/approval | Stop at Step 4 |
| Multiple unrelated tasks in one PR | One coherent task per PR |
| Multiple repositories in one PR | Separate PR for each repository |
| Secrets or credentials in code/docs/logs | Approved secret manager; never expose values |
| Deployment inferred from merge approval | Separate deployment authorization |
| Claiming tests, merge or deployment without evidence | Use evidence-backed status labels |

## 4. Mapping to the existing DR-DK lifecycle

The detailed OS-AI lifecycle remains in force. The six Owner steps group it as follows:

| Owner step | Existing DR-DK lifecycle activities |
|---|---|
| 1. Human idea | INTAKE, POLICY_CHECK, INSPECT, PLAN |
| 2. AI code | BRANCH, IMPLEMENT, TEST, REVIEW_PACKAGE |
| 3. Pull request | PR_OPEN |
| 4. Owner review | OWNER_REVIEW |
| 5. Merge | OWNER_MERGE, post-merge read-back |
| 6. Deploy | Separately authorized release/deploy and live verification |

Security, policy, provenance, privacy, idempotency and evidence checks apply throughout; they are not optional extra stages that can be skipped.

## 5. Required status vocabulary

- **PASS:** the named check ran and its evidence was inspected.
- **FAIL:** the named check ran and failed.
- **NOT TESTED:** the check was not run.
- **NOT VERIFIED:** evidence is unavailable or insufficient.
- **BLOCKED:** a concrete dependency or permission prevents progress.
- **TODO:** work remains.
- **WAITING FOR OWNER:** an explicit Owner decision or approval is required.

A successful file write is not a test. A PR is not a merge. A merge is not a deployment. A deployment URL is not proof that the live behavior is correct until it is checked.

## 6. PR evidence checklist

Every implementation PR should include:
- [ ] Exact repository and base branch.
- [ ] Owner-authorized goal, scope and acceptance criteria.
- [ ] Feature branch, head commit SHA and changed paths.
- [ ] One-task / one-repository scope confirmation.
- [ ] Tests/checks run and observed outcomes.
- [ ] Checks not run and limitations.
- [ ] Security, secret, privacy, provenance and licence notes.
- [ ] Complete diff review and branch read-back.
- [ ] PR URL and exact Owner action required.

## 7. Current implementation boundary

This document is an execution specification. It does not itself implement a GitHub automation worker, branch protection, required reviews, CI enforcement, deployment adapter, screenshot capture, or cross-repository runtime. Each capability must be implemented and independently tested before it is reported as operational.

**Final authority:** Abu Taher remains the Human Owner. The AI prepares work and evidence, then waits at the Owner Review gate.
