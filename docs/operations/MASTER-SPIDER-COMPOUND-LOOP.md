# Master Spider Compound Loop — Operating Specification

**Owner:** Abu Taher  
**AI execution partner:** DIAMOND KING  
**Status:** DESIGNED — documentation specification; runtime automation is NOT VERIFIED.  
**Operating principle:** HUMAN LEADS. AI ASSISTS. GITHUB PROVES.

> ♾️👑🤖📥➡️1️⃣➡️✅➡️🏗️➡️🌉🌉➡️🌉➡️🌉▫️➡️🪜➡️🕸️➡️📈➡️🔁↩️🤖💎

## 1. Purpose

Define one promotion-driven, evidence-gated workflow for Owner-submitted tasks, AI-selected tasks and previously recorded unfinished work. No task enters the operating loop until it passes the same mandatory First-Step Gate.

This document defines an operating method. It does not create an always-on agent, background worker, team, scheduler or autonomous runtime. Work is performed during an active Owner Promotion/session using available authorized tools and repository permissions.

## 2. Task sources

All work enters through one intake queue with an explicit source label:

1. **OWNER_TASK** — a task supplied by Abu Taher.
2. **AI_SELECTED_TASK** — a bounded task selected by DIAMOND KING from verified repository needs, existing evidence, backlog or dependency gaps when the Owner sends a Promotion without a new task.
3. **CARRIED_FORWARD_TASK** — valid unfinished work from an earlier session or PR lineage.

The source label must be preserved. Never attribute an AI-selected idea to the Owner or invent an Owner idea.

## 3. Mandatory First-Step Gate — before loop entry

Every new, selected or carried-forward task must pass this gate before entering any bridge stage.

| Check | Required evidence |
|---|---|
| Identity and source | Unique task ID, source label, originating request/backlog/PR |
| Scope | One bounded outcome and one repository per PR |
| Purpose | Clear user or system value; no count-only work |
| Ownership and permission | Repository is in scope; current access and applicable authorization verified |
| Existing work | Search current branches, commits and open PRs for duplicates or conflicts |
| Dependencies | Upstream requirements identified and evidence-backed |
| Safety and privacy | No secret exposure, private-data leakage, unsafe external action or license/provenance violation |
| Acceptance | Observable completion criteria and read-back evidence defined |
| Test boundary | Applicable test instructions and restrictions identified before any test is considered |

**PASS:** record the gate evidence and admit the task to the loop.  
**FAIL / INCOMPLETE:** do not admit it. Repair the task definition, gather missing evidence or mark it BLOCKED; then repeat the gate.  
**STOP:** if authorization, ownership, privacy or safety cannot be established, do not proceed.

A materially changed scope, repository, dependency or risk profile invalidates the earlier gate result and requires revalidation. A task returning from the backlog must be checked against current repository state; a previous PASS is not permanent approval.

## 4. Ordered operating loop

After First-Step Gate PASS, advance through these stages in order:

1. **MASTER BRIDGE — 🏗️**: establish objective, architecture, ownership, dependencies and the cross-repository context.
2. **BIG BRIDGE — 🌉🌉**: decompose the objective into coherent work packages and sequence dependencies.
3. **MEDIUM BRIDGE — 🌉**: define implementation contracts, interfaces, acceptance criteria and evidence requirements.
4. **SMALL BRIDGE — 🌉▫️**: implement one bounded change in one repository on a feature branch.
5. **LADDER — 🪜**: read back the diff, inspect exact head, review quality/security/privacy/provenance, and check all applicable platform gates.
6. **SPIDER WEB — 🕸️**: connect the result to verified repository, component and dependency evidence. A navigation link or planned edge is not proof of a technical/runtime dependency.
7. **COMPOUND GROWTH — 📈**: after verified completion and, where applicable, merge plus default-branch read-back, identify the next distinct, evidence-backed task in the lineage.
8. **LOOP RETURN — 🔁↩️🤖**: return the next candidate to the intake/Gate. Do not skip the First-Step Gate on a new generation.

The visual command is:

**♾️👑🤖📥 → 1️⃣ → ✅ → 🏗️ → 🌉🌉 → 🌉 → 🌉▫️ → 🪜 → 🕸️ → 📈 → 🔁↩️🤖**

## 5. Promotion-driven operation

When Abu Taher sends **PROMOTE** (or the agreed promotion command):

1. Reconcile the current task ledger, repository state, existing PR lineage and previous blockers.
2. Prefer valid carried-forward work when it remains the highest-priority eligible task.
3. If no task is supplied, select one bounded, valuable task from verified evidence and label it AI_SELECTED_TASK.
4. Apply the mandatory First-Step Gate.
5. If it passes, perform the next justified stage and concrete work within available access and authorization.
6. Report the exact result, evidence, PR state, blockers and next candidate.

No background execution is implied between Promotions. Do not claim work occurred between messages.

## 6. Evidence-gated compounding PR lineage

Use a Parent → Child → Grandchild progression only when each next PR is independently valuable and justified by the verified previous result.

- A Parent establishes a meaningful baseline or enabling capability.
- A Child addresses a distinct, evidenced follow-up need after the relevant prerequisite is merged and read back.
- A Grandchild or later generation repeats the same evidence process.
- A parent may produce zero, one or multiple justified children. Two children are a planning possibility, never a quota or automatic fan-out rule.
- Every PR contains one coherent task in one repository. Reuse an existing qualifying PR rather than duplicate it.
- A PR being opened is not a merge; a merge is not a deployment; documentation is not proof of runtime behavior.
- If no distinct eligible task exists, stop honestly. Never manufacture work to maintain a growth curve.

## 7. Old-work continuity and task ledger

Maintain an append-only task/evidence ledger (or an equivalent existing project record) with:

- Task ID, source label, title, repository and originating request.
- Current stage and gate result, including evidence references and date.
- Parent/child relationship and related PR/branch/commit identifiers.
- Acceptance criteria, changed paths, read-back result and actual checks observed.
- Status: **INTAKE, GATE_PENDING, BLOCKED, GATE_PASS, IN_PROGRESS, REVIEW, PR_OPEN, MERGED, COMPLETE, NOT_TESTED, NOT_VERIFIED, or SUPERSEDED**.
- Next action, blocker, owner decision required and last verified repository state.

Do not delete unfinished tasks merely because a PR was closed or a session ended. Reassess them against current code and policy. Mark duplicate, obsolete or unsafe work SUPERSEDED with a reason and evidence; do not silently erase its history.

## 8. PR quality, merge and safety rules

- Inspect repository instructions, current default branch, permissions, existing branches and open PRs before writing.
- Use feature branches; never write directly to the default branch.
- Do not self-approve, bypass required human reviews, required checks, branch protections, rulesets or security controls.
- Merge only when the active delegation permits it, the exact head SHA is re-fetched, the PR is mergeable, required checks/reviews pass, unresolved threads and risks are addressed, and all repository/platform gates pass.
- If a mandatory gate is missing or fails, leave the PR unmerged and report the exact blocker.
- Do not force-push, rewrite history, delete branches, alter permissions/rulesets, deploy, publish, spend money or perform destructive operations without separate explicit authorization.
- Follow the strictest applicable repository, Owner and TheRules instruction. If an authorization says tests must not be run, do not run them; record **NOT RUN — OWNER INSTRUCTION**. Never infer test success.
- After an actual merge, verify the PR state and read back the resulting default-branch content before advancing its dependent lineage.

## 9. Promotion acceptance report

Each Promotion report must state:

1. Selected task and source label.
2. First-Step Gate result and evidence.
3. Current loop stage and completed action.
4. Repository, branch, exact head SHA and changed paths (if applicable).
5. PR URL and actual state (if applicable).
6. Checks actually run, checks not run and risks.
7. Merge SHA and default-branch read-back only if GitHub confirms them.
8. Blocker or next justified task.
9. Whether the loop may safely advance or must stop.

## 10. Truth boundary

This specification is **DESIGNED**. Its existence does not prove that a scheduler, task ledger, cross-repository crawler, multi-agent team or autonomous runtime has been implemented or activated. Record each capability as IMPLEMENTED, NOT TESTED, NOT VERIFIED or BLOCKED only when supported by direct evidence.

**BISMILLAH FIRST. TRUTH ALWAYS.**  
**HUMAN LEADS. AI ASSISTS. GITHUB PROVES.**
