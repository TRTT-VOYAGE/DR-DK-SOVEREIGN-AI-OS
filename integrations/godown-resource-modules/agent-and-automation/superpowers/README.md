# superpowers

- **OS-AI category:** `agent-and-automation`
- **Inventory sequence:** 12 · **Batch:** 2
- **Source repository:** [TRTT-VOYAGE/superpowers](https://github.com/TRTT-VOYAGE/superpowers)
- **Repository ID:** `1473784251`
- **Source class:** `fork`
- **Upstream:** [https://github.com/obra/superpowers](https://github.com/obra/superpowers)
- **Source default branch at blueprint:** `main`
- **Pinned source commit:** **NOT PINNED** — resolve live HEAD before any code-level review

## Intended OS-AI role

Extract TDD/spec/review process patterns into OS-AI docs/tests; avoid copying implementation until file-level rights check.

**Proposed priority:** `P1`  
**Proposed promotion mode:** `PROCESS_PATTERN_AFTER_APPROVAL`  
**Proposed OS-AI destination:** `docs/godown-candidate-reviews/`

## Rights and risk

- **License identifier in prior audit:** `MIT`
- **License status:** `SPDX_REPORTED_REQUIRES_TEXT_REVIEW`
- **Rights gate:** `PARTIAL_METADATA_ONLY`
- **Duplicate status:** `NO_EXACT_PATH_DUPLICATE_FOUND`
- **Known blocking risk:** MIT text present and fork matched upstream at audit; still needs exact snapshot, attribution and security review.

The license identifier is a discovery result, not legal clearance. Inspect the actual license and all applicable notices at the pinned source commit. Fork ownership does not confer ownership of upstream code.

## Current OS-AI intake state

| Gate | State |
|---|---|
| Source identity / exact commit pin | NOT TESTED / NOT PINNED |
| License and NOTICE review | NOT TESTED |
| Provenance and fork divergence | NOT TESTED |
| Dependency / supply-chain review | NOT TESTED |
| Security / workflow / secret review | NOT TESTED |
| Privacy / data boundary review | NOT TESTED |
| Duplicate / destination review | NOT TESTED |
| Owner approval | PENDING |
| Reuse decision | **HOLD** |
| OS-AI transfer | **NOT TRANSFERRED** |

## Module boundary

This folder is a metadata and adapter-intent record only. It does not contain source code, binaries, assets, workflow files, credentials, data or a runnable integration. Keep the source repository independent and unchanged.

If approved later, implement a small OS-AI-native adapter or contract in a scoped feature branch and PR. Do not copy an entire upstream repository into this module.

## Acceptance criteria before implementation

- [ ] Verify live repository ID, owner/name, visibility and default branch.
- [ ] Pin exact source HEAD and compare the fork with its upstream parent.
- [ ] Review complete license, NOTICE, copyright and asset provenance.
- [ ] Produce dependency inventory/SBOM and vulnerability results.
- [ ] Review workflows, executable scripts, permissions, secrets and external network calls.
- [ ] Complete privacy, threat-model and duplicate checks.
- [ ] Record explicit per-resource Owner approval and approved destination paths.
- [ ] Implement a narrow interface with automated tests, read-back and PR evidence.

**Truth status:** metadata workspace created; integration NOT TESTED; source transfer NOT AUTHORIZED and NOT PERFORMED.
