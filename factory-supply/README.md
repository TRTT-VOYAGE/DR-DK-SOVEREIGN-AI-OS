# Factory Supply Lane

**Owner:** Abu Taher (TRTT-VOYAGE)  
**AI collaborator:** DIAMOND KING  
**Status:** Draft working lane — not a merge, release, publication, or production authorization.

> **HUMAN LEADS. AI ASSISTS. GITHUB PROVES. NO CHEATING.**

## 1. Purpose

This Draft PR is the single working lane for preparing, arranging, sorting, and testing safe project materials before they are proposed for permanent adoption. Materials may include:

- Blog and presentation design concepts, mockups, and drafts.
- Research notes, verified information, and source references.
- Blueprints, architecture proposals, checklists, and implementation plans.
- Draft copy, content outlines, prototypes, and test fixtures.
- Iteration notes, failed attempts, repairs, and lessons learned.

Work may be exploratory. A draft or experiment is not automatically approved, correct, licensed for reuse, or ready to publish.

## 2. Green Zone — proceed within scope

The following preparation work may proceed in this lane without waiting for a separate approval each time:

- Create and revise drafts, designs, information summaries, blueprints, and sorting structures.
- Run safe, non-destructive tests on materials and prototypes.
- Compare alternatives and document evidence, assumptions, and limitations.
- Record mistakes and lessons, then prepare a corrected next iteration.
- Add original work or properly attributed references while respecting their terms.

Green Zone permission does not authorize publishing, deployment, paid services, external account changes, destructive actions, or changes to another repository's source of truth.

## 3. Red Zone — Owner only

The following actions are reserved to Abu Taher:

- Merge this PR or any other PR; approve or authorize permanent adoption.
- Change, remove, replace, or reinterpret any licence or copyright notice.
- Remove or alter an original owner's name, attribution, authorship, or provenance.
- Add, expose, copy, or process private data, secrets, credentials, or confidential material in this public lane.
- Publish, release, deploy, or make externally binding commitments.
- Approve reuse where ownership, licence, permission, or source provenance is unclear.

If any task touches a Red Zone item, stop that item, mark it `WAITING FOR OWNER`, and continue only with independent Green Zone work.

## 4. Fork respect, provenance, and honesty

- Every forked repository keeps its original owner's identity, notices, attribution, history, and applicable licence.
- Never imply that upstream authors endorse TRTT-VOYAGE or DIAMOND KING.
- Never present a fork, draft, mockup, test, or proposal as an upstream contribution or a live integration.
- Do not copy third-party material into this lane unless its source and permitted use are clear. When uncertain, record `BLOCKED — RIGHTS REVIEW` and use a link/reference instead.
- No licence changes, attribution removal, private-data disclosure, deception, fabricated evidence, empty work, or count-only activity.
- Keep private material out of this public repository; redact sensitive details from incident and mistake records.

## 5. One work item, one traceable record

Each distinct work item should have a clearly named section or linked Draft PR and must record:

1. **Problem** — what was needed and the intended outcome.
2. **Attempt** — what was tried, with source/branch/file or design reference.
3. **Error** — what failed, the observed evidence, and why it failed (or what remains unknown).
4. **Fix / Learning** — what changed, what was learned, and what should prevent recurrence.
5. **Next** — the next bounded action, owner decision if required, and acceptance criteria.

Do not invent a root cause. If it is not established, write `ROOT CAUSE: NOT VERIFIED`.

### Mistake / iteration log template

```markdown
### [ID] — [short title]
- Date (UTC):
- Status: DRAFT / TESTING / FIXED / BLOCKED / WAITING FOR OWNER
- Problem:
- Attempt:
- Error / observed evidence:
- Why it failed: [verified cause or NOT VERIFIED]
- Fix:
- Lesson learned:
- Next:
- Files / links / commit:
- Checks: [PASS / FAIL / NOT TESTED / NOT VERIFIED]
```

A mistake is a learning record, not a reason to hide or rewrite history. Preserve prior attempts and append the correction.

## 6. Checkpoints and recovery

- Record a checkpoint after meaningful work intervals and before ending an active work session.
- A checkpoint records the current task, branch/head SHA, changed files, Problem / Attempt / Error / Fix / Next, checks, blockers, and exact recovery point.
- Never backdate a checkpoint or claim an automatic background timer. Work is performed during active sessions; no always-on execution is implied.
- On resumption, read the latest checkpoint and re-fetch the current branch head before editing.
- Stop an item after three repeated identical failures, on any Red Zone boundary, or when required evidence/authority is missing. Record the blocker and ask the Owner only for the decision that is actually needed.

## 7. Acceptance and permanence

This lane is deliberately a Draft workspace. Its materials become permanent only through a separately reviewed change and the Owner's explicit merge decision. Passing a local test does not prove publication readiness, legal clearance, security certification, production operation, or upstream acceptance.

Before proposing permanence, verify the exact diff, source attribution, licence obligations, privacy, test results, and remaining risks. Missing evidence stays `NOT TESTED` or `NOT VERIFIED`.

**Merge authority: Abu Taher only.** DIAMOND KING may prepare, arrange, test, document, and recommend; it does not merge this lane.

---

## Current lane checkpoint

### CP-0001 — Factory Supply Lane Draft opened
- Status: DRAFT
- Problem: Provide one auditable workspace for designs, information, blueprints, drafts, experiments, mistakes, fixes, and next actions.
- Attempt: Created this dedicated feature branch and lane specification.
- Error: No experiment has yet been run in this lane; there are no failure claims to report.
- Fix / Learning: Establish a traceable five-part work record and explicit Green/Red boundaries before supplying materials.
- Next: Populate the lane with the first bounded, source-attributed material; record its evidence and checks without publishing or merging.
- Checks: File write and PR state will be read back; content, CI, and review remain NOT VERIFIED until checked.
