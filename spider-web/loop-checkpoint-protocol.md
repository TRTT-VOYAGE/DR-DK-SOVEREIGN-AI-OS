# Persistent Loop Checkpoint Protocol

**Status:** PROPOSED — Draft PR; not yet permanent  
**Owner:** TRTT-VOYAGE  
**Applies to:** Work tracked through GitHub Pull Requests in the LOOP BOSS / Spider Web workflow  
**Mother record:** [CORE Mother PR #682](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/682)

## 1. Operating principle

A Pull Request is the durable work record. Chat is an intake and coordination channel, not the authoritative project ledger. Keep problem statements, attempts, errors, fixes, evidence, decisions, and next actions in the relevant PR and its linked task record.

**One bounded work item = one Draft PR.** Do not combine unrelated problems in one PR. Do not create empty, duplicate, artificial, or count-only PRs. A PR must contain a real, scoped, reviewable change or a clearly identified proposal that is itself reviewable.

## 2. Required five-part work log

Every work PR must maintain these five sections in its description. Update them at each meaningful iteration and checkpoint; preserve earlier decisions and relevant evidence rather than silently erasing history.

### Problem
- What is wrong or missing?
- What is the observed impact and scope?
- What exact evidence reproduces or demonstrates it?

### Attempt
- What was tried?
- Which files, commands, workflows, or approaches were involved?
- What was the result of each attempt?

### Error
- What failed, where, and under what conditions?
- Include concise error output, failing test/check names, and exact commit/workflow references.
- Distinguish confirmed root cause from a hypothesis.

### Fix
- What change addresses the confirmed cause?
- Why is the change safe and within scope?
- Which tests/reviews/checks validate it? Mark unrun checks as NOT_TESTED.

### Next
- The single next action, its owner, and any dependency.
- Current PR Staircase stage and blockers.
- What evidence is required before proceeding.

## 3. Checkpoint cadence and recovery

- Target a durable checkpoint approximately every 5 minutes during an active run, and always before voluntarily stopping or handing work off.
- A checkpoint records the current five-part log, current branch and exact head SHA, changed paths, completed actions, test/check states, blockers, and next action.
- A 20-minute run is a planning window, not a guarantee of uninterrupted execution. If a tool, agent, session, or time limit stops work, do not claim background execution. Resume from the latest verified GitHub checkpoint.
- On resumption, reread the PR, branch head, diff, checks, and latest checkpoint before continuing. Never assume chat context is complete or that an earlier command succeeded.
- Keep one PR per bounded work item. If the scope materially changes, create a separately linked PR rather than hiding unrelated work in the existing one.

## 4. Stop / red-zone rules

Stop the affected work item immediately when any of these conditions occurs:

1. The same materially identical error has occurred three times without a verified new diagnosis or corrective change.
2. A security, privacy, secret-exposure, destructive-operation, data-loss, or other defined Red Zone condition is encountered.
3. The explicitly approved cost, time, API, or resource budget is reached or exceeded.
4. Repository instructions, permissions, required reviews, branch protections, or the task's authorization boundary are unclear or conflict.
5. The evidence needed to make a safe change is unavailable.

When stopping, write the reason and evidence in the PR's **Error** and **Next** sections, mark the task BLOCKED or WAITING_FOR_OWNER as appropriate, and do not continue by bypassing the gate. A budget must be explicitly set by the Owner or governing project policy; this protocol does not invent a numeric spending limit.

## 5. PR lifecycle and permanence

- Open work as a Draft PR against the repository's permitted default/base branch.
- Keep the five-part log and checkpoint evidence in that PR; link its task and direct Parent PR where applicable.
- Follow the repository's own instructions, First-Step Gate, security controls, required reviews, and CI checks.
- Use the governed PR Staircase: PR_OPENED → REVIEW → TEST → ELIGIBLE_FOR_OWNER_APPROVAL → OWNER-ONLY MERGE.
- A Draft PR is a proposal and durable checkpoint, not an approved or permanent change. It becomes part of the default branch only after required review/checks and explicit human Owner approval/merge.
- The assistant must not merge, bypass branch protection, self-approve, deploy, or claim permanence before GitHub confirms the merge and the default-branch read-back.
- After Owner merge, record the merge commit SHA and verify the resulting content on the default branch.

## 6. Minimal checkpoint template

Copy this template into each work PR and update it as work progresses:

```markdown
## Problem
- Observation:
- Impact/scope:
- Evidence:

## Attempt
- Attempt(s):
- Result(s):

## Error
- Failure:
- Confirmed root cause / hypothesis:
- Evidence:

## Fix
- Change:
- Rationale:
- Validation (PASS / FAIL / NOT_TESTED):

## Next
- Next action:
- Owner/dependency:
- Current PR stage:
- Blocker:
- Exact branch/head SHA:
- Last checkpoint (UTC):
```

## 7. Truth boundary

This protocol defines a human-governed, PR-backed work-recording method. It does **not** create an always-on agent, a guaranteed five-minute timer, autonomous infinite execution, guaranteed parallel API calls, a spending authorization, automatic approvals/merges, or deployment authority. Checkpoints are written when work is actively being performed and the GitHub operation succeeds.

---

**Review requested:** Validate this protocol against current CORE governance and repository instructions. Keep this PR in Draft until review and required checks are complete. Owner-only merge.
