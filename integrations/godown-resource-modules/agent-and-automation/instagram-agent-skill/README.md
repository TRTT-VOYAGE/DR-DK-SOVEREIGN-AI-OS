# instagram-agent-skill

- **OS-AI category:** `agent-and-automation`
- **Inventory sequence:** 30 · **Batch:** 3
- **Source repository:** [TRTT-VOYAGE/instagram-agent-skill](https://github.com/TRTT-VOYAGE/instagram-agent-skill)
- **Repository ID:** `1473795335`
- **Source class:** `fork`
- **Upstream:** [https://github.com/Jakeschincariol/instagram-agent-skill](https://github.com/Jakeschincariol/instagram-agent-skill)
- **Source default branch at blueprint:** `main`
- **Pinned source commit:** **NOT PINNED** — resolve live HEAD before code-level review

## Intended OS-AI role

Reference the existing Godown snapshot; no duplicate skill import. Any social action must require explicit owner approval.

**Priority:** `P3` · **Promotion mode:** `NO_DUPLICATE_REFERENCE`  
**Proposed destination:** `registry/external-references/`

## Rights and risk

- **License identifier in prior audit:** `MIT`
- **License status:** `SPDX_REPORTED_REQUIRES_TEXT_REVIEW`
- **Rights gate:** `PARTIAL_METADATA_ONLY`
- **Duplicate status:** `DUPLICATE_EXISTS`
- **Known blocker:** Exact duplicate module already exists in Godown; social-platform automation also requires permission and policy review.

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
