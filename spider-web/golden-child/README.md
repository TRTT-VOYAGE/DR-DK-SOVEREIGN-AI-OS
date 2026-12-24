# Spider Web Golden Child — Factory Reference

**Human Owner:** ABU TAHER  
**AI engineering partner:** DIAMOND KING ASSISTANT  
**Factory:** TRTT-LOOP-BOSS-CORE  
**Historical Parent baseline:** [PR #616 — MERGED](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/616)  
**Permanent Mother Task Pool:** [PR #682 — OPEN · NEVER MERGE](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/682)  
**Golden Child baseline:** [PR #622 — MERGED](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/622)  
**Operating principle:** HUMAN LEADS. AI ASSISTS. GITHUB PROVES.

## Purpose

This directory defines the reusable Golden Child contract for the TRTT-VOYAGE Spider Web. Each repository-specific Child PR must be independently scoped, traceable to one target repository, and backed by exact GitHub evidence.

The Golden Child is a repeatable PR pattern—not a claim that the fleet is already connected or that background workers are running.

## Target model

| Layer | Logical target | Meaning |
|---|---:|---|
| GPU/NPU parallel capacity | 10,000 | Architecture capacity target; not provisioned hardware or active workers |
| LOOP activation | 100,000 | Logical orchestration target; not completed jobs |
| Full Spider Web | 1,000,000 | Sparse logical task namespace; not one million running jobs |

Implementations must remain bounded by actual GitHub permissions, workflow controls, repository policy and available runtime. Never convert a logical target into a live-capacity claim.

## Golden Child package

- [Child PR contract](./CHILD-PR-CONTRACT.md) — required lifecycle, scope and evidence rules.
- [Child manifest schema](./child-manifest.schema.json) — machine-readable minimum contract.
- [Example manifest](./child-manifest.example.json) — historical repository-specific example.
- [Current Child manifests](./instances/) — task-linked manifest records for active Golden Child PRs.
- [Evidence record](./evidence-record.md) — required result labels and evidence fields.
- [Permanent Mother Task Pool](../mother-task-pool/README.md) — durable task IDs, dependencies, lineage and append-only event history.
- [Lineage validator](./validate_lineage.py) and [regression tests](./test_validate_lineage.py) — dynamically discover every current DKLP-####.json manifest and First-Step Gate sidecar, bind each gate to its Child PR, and preserve the historical baseline separately.
- [First-Step Gate evidence](./instances/DKLP-0002.first-step-gate.json) and [schema](./first-step-gate.schema.json) — all ten preflight checks, evidence references and explicit no-merge/no-publish/no-deploy authority.

## Factory cycle

1. Select one canonical repository identity.
2. Select exactly one task ID from the permanent Mother Task Pool PR #682, verify the most relevant merged Parent, and create one scoped feature branch from the target repository's current default branch.
3. Put all repository-specific implementation and evidence in that Child PR.
4. Keep public/private boundaries intact; never copy private data into public work.
5. Record exact head SHA, changed paths, checks and results.
6. Fix failures on the same branch and preserve the evidence trail.
7. Keep historical Parent #616 as the merged control-hub baseline. Use the separate Mother Task Pool PR #682 as the permanent task/evidence index; it is OPEN and must NEVER be merged or closed. It is not a Git parent.
8. Include the Mother PR URL, one task ID, generation and parent task/PR in each Child manifest. Keep Child PRs open for validation; merge only under the active Owner delegation after exact-head checks and all GitHub-enforced reviews, branch protections and platform gates pass. Never self-approve or bypass a gate.
9. Update the Mother Task Pool branch with the Child PR URL and verified state, and update the Child's repository-local evidence record. Do not rely on editing a merged PR.



## Evidence-gated compounding lineage

The intended growth shape is **1 Parent → up to 2 Children → up to 4 Grandchildren → up to 8 next-generation tasks**. This is a bounded planning pattern, not a PR quota or an automatic generator.

- A parent may produce up to two child tasks only when each has a distinct repository scope, acceptance criteria and independently testable outcome.
- A merged Child may produce up to two Grandchildren only after its exact source head, merge commit and default-branch read-back are verified and recorded.
- Each descendant records one task ID, its parent task ID, generation = parent generation + 1, and the parent in its dependency list.
- Every Child PR remains one coherent task in one repository and passes its own First-Step Gate, exact-head CI and applicable repository policy.
- If only one real follow-on task exists, create one; if none exists, stop. Never create placeholders, split duplicate work or inflate PR counts to fill a generation.
- Cross-repository work must independently pass the target repository's governance and privacy gates. A lineage edge is not a technical/API/runtime dependency.
- This contract does not create background workers, a scheduler, automatic PR fan-out, automatic merge, runtime activation or deployment.

## Current proof boundary

The Discovery Hub's measured 15-repository review reported 15/15 README reads, 84 README-reference lines and 28 directed repository pairs. These are documentation/navigation relationships only. They do not prove technical dependencies, API calls, runtime integrations, deployments or live orchestration.

**Historical Parent PR #616:** MERGED (see [GitHub record](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/616)).  
**Golden Child baseline PR #622:** MERGED; exact head `109f0cc6701c669f18ee505fec4116791b623667`.  
**Exact-head statuses / workflow runs for PR #622:** NOT TESTED / none returned.  
**Runtime activation:** NOT IMPLEMENTED / NOT VERIFIED.  
**Fleet-wide technical dependency graph:** NOT VERIFIED.
