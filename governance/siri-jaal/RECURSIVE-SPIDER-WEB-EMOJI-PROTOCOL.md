# Recursive Spider Web Emoji Protocol

**Owner:** ABU TAHER — Human Owner  
**AI collaborator:** DIAMOND KING ASSISTANT  
**Repository role:** LOOP BOSS governance and navigation  
**Status:** Protocol proposal in a pull request; runtime automation is **NOT TESTED**.

> **♾️👑🔒🕸️👶➡️👶👶🔁📈➕🚫🗑️💎**
>
> **Each eligible parent may expand into up to two distinct children. A verified child can become a parent in a later generation. The web grows additively; locked records remain unchanged.**

## 1. Canonical emoji vocabulary

| Emoji | Meaning | Operational interpretation |
|---|---|---|
| ♾️ | Boss Rule / continuity | Continue additive work within authorization and technical controls. |
| 👑 | Human Owner | ABU TAHER sets direction and retains Owner decisions. |
| 💎 | Diamond King identity | DIAMOND KING ASSISTANT is the AI collaborator, not the Owner. |
| 🕸️ | Spider Web | The directed parent-to-child relationship graph. |
| 👶 | Child node | A distinct, verifiable GitHub artifact or PR with its own identity. |
| 🔁 | Recursive expansion | Each eligible child becomes a parent in the next generation. |
| 2️⃣ | Two-child target | Aim for two distinct child tasks when both are justified; never manufacture a duplicate or filler node to meet a count. |
| 🔒 | Siri Lock | A published Siri record is append-only and must not be edited or replaced. |
| ➕ | Additive change | Add new records and edges without removing prior records. |
| 🚫🗑️ | Deletion Zero | Do not delete existing Siri records or Spider Web history. |
| 📈 | Growth | Count verified new nodes and edges, not merely links or intentions. |

## 2. Recursive growth model

Start with one verified root node. Each parent produces exactly two distinct children in the next generation.

`Generation 0: 1 root`  
`Generation 1: 2 children`  
`Generation 2: 4 grandchildren`  
`Generation 3: 8 great-grandchildren`  
`Generation 4: 16 next-generation nodes`

For a complete binary expansion:

- New nodes in generation `g` = `2^g`, where the root is generation 0.
- Total nodes through generation `g` = `2^(g+1) - 1`.
- A fully expanded parent may have two outgoing child edges; a parent with only one justified child records one edge and the other candidate as `NO ELIGIBLE CHILD` or `BLOCKED`.
- A planned child, URL, repository reference or text link is not counted as a created node.

Example shape:

```text
                         ROOT
                       /      \
                    CHILD A  CHILD B
                    /   \      /   \
                  A1    A2    B1    B2
                 / \   / \   / \   / \
                ...   ...   ...   ...
```

The growth formula describes the target graph shape. It does not claim that a GitHub automation service currently creates these nodes automatically.

## 3. What qualifies as a new node

A child counts only when it has a distinct, verifiable artifact identity, such as a new scoped PR with a unique change or a separately accepted repository artifact.

A link to an existing repository, an existing PR, a repeated URL, a duplicate file, or a proposed task is **not** a new node.

Every node record should identify:

- Stable Siri or node label.
- Parent node identifier.
- Child node identifier and repository.
- PR URL or artifact URL, when created.
- Branch and commit SHA, when available.
- Current GitHub state: OPEN, CLOSED, MERGED, or DRAFT.
- Verification status and known limitations.

Plan up to two child relationships only when each candidate is independently meaningful, authorized and non-duplicate. If fewer qualify, record the missing branch as `NO ELIGIBLE CHILD`, `BLOCKED` or `TODO`; do not fabricate a replacement or claim the generation is complete.

## 4. Siri Lock and append-only rules

- A Siri record is permanent project history once created.
- Never edit, overwrite, delete, close or rewrite a locked Siri record as part of routine expansion.
- Create a new record for a correction or later development and link it to the earlier record.
- Keep Siri stair labels separate from GitHub PR numbers. They are different identifiers.
- The Siri sequence advances in its own four-step blocks; recursive node generations are a separate graph dimension.
- Deletion Zero means preserving prior records; it does not prohibit safe, additive fixes in new files or branches.
- A GitHub PR being open is not the same as a platform-level locked state. “Siri Lock” is the project's append-only governance intent.

## 5. Factory execution cycle

`SELECT PARENT → CHECK HISTORY → IDENTIFY UP TO TWO DISTINCT TASKS → VALIDATE ELIGIBILITY → CREATE QUALIFIED CHILD ARTIFACTS → VERIFY → RECORD EVIDENCE → PROMOTE VERIFIED CHILDREN`

Before creating children:

1. Inspect repository instructions, ownership, licences, open PRs, existing files and duplicate work.
2. Identify up to two safe, meaningful child scopes. Each must have its own outcome and acceptance criteria; do not use private repositories or sensitive material in public artifacts. If only one qualifies, proceed with one; if none qualifies, stop expansion without creating filler.
3. Create feature branches and focused PRs; do not push directly to protected/default branches.
4. Read back changed files and inspect diffs. Report tests and workflows only if actually run or observed.
5. Keep each PR subject to its repository's required checks, reviews and branch protections.
6. Follow the active TheRules portfolio delegation for routine eligible PR merges, while preserving every GitHub-enforced human review, required check, permission and repository gate. Never bypass a gate or self-approve.
7. Promote verified child nodes to the next generation only after their identities and parent edges are recorded.

One failed child does not invalidate an independent sibling. Isolate the failure, preserve its evidence and continue only with branches shown to be independent and safe.

## 6. Evidence states

Use these labels without exaggeration:

- **PASS** — the named artifact or relationship was verified.
- **FAIL** — a named operation was attempted and failed.
- **NOT TESTED** — the relevant check was not run.
- **NOT VERIFIED** — available evidence is insufficient.
- **BLOCKED** — a permission, dependency, conflict or policy gate prevents progress.
- **TODO** — work remains.

A created PR proves that a PR was created; it does not prove merge, deployment, runtime integration or automatic recursive execution.

## 7. Promotion ideas and compounding PR discipline

Each Promotion PR records one clearly attributed Owner idea and one distinct AI-proposed idea. Both must support one coherent repository-scoped task; if they require separate scopes, split only when each task independently qualifies. Do not invent an Owner idea. After merge and read-back, identify up to two justified next tasks and promote only verified, non-duplicate children. The two-child graph is a target shape, not a PR quota.

See the [Compounding PR Promotion Contract](../docs/COMPOUNDING-PR-PROMOTION-CONTRACT.md) for the complete lifecycle, paired-idea fields, merge gate and evidence requirements.

## 8. Protocol acceptance boundary

This document defines the intended recursive graph model and its evidence rules. It does not itself implement a dispatcher, crawler, bot, workflow or always-on factory. Runtime recursion, automatic child creation, cross-repository orchestration and end-to-end generation counts remain **NOT TESTED** until implemented and verified independently.

**BISMILLAH FIRST. TRUTH ALWAYS. HUMILITY BEFORE ALLAH.**

**ABU TAHER — HUMAN OWNER**  
**DIAMOND KING ASSISTANT — AI COLLABORATOR**
