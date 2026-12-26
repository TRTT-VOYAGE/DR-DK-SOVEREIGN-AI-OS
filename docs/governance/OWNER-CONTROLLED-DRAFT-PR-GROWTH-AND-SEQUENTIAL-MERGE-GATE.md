# Owner-Controlled Draft PR Growth and Sequential Merge Gate

**Status:** Proposed policy — Draft PR only  
**Owner:** Human repository Owner  
**Operating principle:** HUMAN LEADS. AI ASSISTS. GITHUB PROVES. NO CHEATING.

## 1. Draft work may grow; merges remain stopped

The repository work may continue to grow through small, useful, reviewable Draft Pull Requests. Work should proceed in stages, with each PR having a clear purpose, bounded file scope, dependency notes, and GitHub evidence.

This policy does not authorize merging this PR or any other PR. All work remains Draft until the human Owner explicitly changes that decision.

## 2. Owner authorization is required for every merge

From the adoption of this policy:

- No PR may be merged without explicit, written authorization from the human Owner.
- Authorization must identify the PR or an unambiguous, specifically named set of PRs. General encouragement to continue work is not merge authorization.
- The Owner may authorize or merge a PR personally. The AI assistant must not merge, enable auto-merge, mark a PR ready for review, or treat silence as approval.
- A successful CI run, review result, mergeable status, green badge, or completed predecessor PR is not permission to merge.

## 3. Sequential merge gate

The merge queue is strictly Owner-controlled:

- If the Owner has not authorized or merged the current gate PR, no subsequent PR may be merged.
- After the Owner authorizes a gate to advance, the next PR still requires its own explicit authorization unless the Owner's instruction names that exact set and sequence.
- No workflow, bot, token, schedule, dispatch, or assistant action may bypass this gate.

Draft creation and testing may continue without merging, provided each new PR is useful, safe, and does not trigger live side effects.

## 4. Assistant responsibilities

The AI assistant is responsible for repository-side preparation within the available GitHub tools:

- inspect relevant repository files, open PRs, and workflow side effects before editing;
- create focused Draft PRs and keep them Draft;
- run or inspect available checks and read back changed files at the exact head SHA;
- report PASS, FAIL, SKIPPED, and NOT TESTED truthfully, with run IDs and commit SHAs where available;
- identify blockers and stop unsafe work rather than silently bypassing a gate.

The Owner is not required to open GitHub or manually inspect every PR for the assistant to continue Draft-only preparation. However, the Owner remains the sole merge authority.

## 5. Evidence and score integrity

Every PR must state its exact head SHA and evidence. Untested checks must be labelled **NOT TESTED**; skipped checks are not PASS. A machine score is **10/10 only when every required test passes; otherwise 0/10**. No percentage, green check, or partial result may be presented as a passing machine score.

## 6. No hidden automation

The human Owner explicitly initiates work. No hidden cron, background polling, scheduled wake-up, automatic merge, deployment, live publication, or production write is authorized by this policy.

## 7. Governing motto

**HUMAN LEADS. AI ASSISTS. GITHUB PROVES. NO CHEATING.**

**One breaks, another supports. Nobody leaves anybody.**
