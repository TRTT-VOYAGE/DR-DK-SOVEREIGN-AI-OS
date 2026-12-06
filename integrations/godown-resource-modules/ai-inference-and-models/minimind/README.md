# minimind

- **OS-AI category:** `ai-inference-and-models`
- **Inventory sequence:** 28 · **Batch:** 3
- **Source repository:** [TRTT-VOYAGE/minimind](https://github.com/TRTT-VOYAGE/minimind)
- **Repository ID:** `1473785392`
- **Source class:** `fork`
- **Upstream:** [https://github.com/jingyaogong/minimind](https://github.com/jingyaogong/minimind)
- **Source default branch at blueprint:** `master`
- **Pinned source commit:** **NOT PINNED** — resolve live HEAD before code-level review

## Intended OS-AI role

Use for offline model research/benchmark planning only; no model weights or datasets imported without provenance checks.

**Priority:** `P3` · **Promotion mode:** `RESEARCH_REFERENCE_ONLY`  
**Proposed destination:** `docs/godown-candidate-reviews/`

## Rights and risk

- **License identifier in prior audit:** `Apache-2.0`
- **License status:** `SPDX_REPORTED_REQUIRES_TEXT_REVIEW`
- **Rights gate:** `PARTIAL_METADATA_ONLY`
- **Duplicate status:** `NO_EXACT_PATH_DUPLICATE_FOUND`
- **Known blocker:** Apache-2.0; upstream-equal snapshot at audit; model weights/data may have separate terms.

License metadata is discovery evidence, not legal clearance. Inspect actual license, notices, copyright headers and bundled assets at the pinned source commit. Fork ownership does not confer ownership of upstream code.

## Current intake state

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

Metadata and adapter-intent record only. No source code, binaries, assets, workflow files, credentials, data or runnable integration are included. Keep the source repository independent and unchanged.

If approved later, implement a small OS-AI-native adapter or contract in a scoped feature branch and PR. Do not copy an entire upstream repository into this module.

## Acceptance criteria

- [ ] Verify live repository ID, owner/name, visibility and default branch.
- [ ] Pin exact source HEAD and compare the fork with its upstream parent.
- [ ] Review complete license, NOTICE, copyright and asset provenance.
- [ ] Produce dependency inventory/SBOM and vulnerability results.
- [ ] Review workflows, executable scripts, permissions, secrets and external network calls.
- [ ] Complete privacy, threat-model and duplicate checks.
- [ ] Record explicit per-resource Owner approval and approved destination paths.
- [ ] Implement a narrow interface with automated tests, read-back and PR evidence.

**Truth status:** metadata workspace created; integration NOT TESTED; source transfer NOT AUTHORIZED and NOT PERFORMED.
