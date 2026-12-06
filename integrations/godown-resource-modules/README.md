# Godown resource modules — metadata-only intake

This directory contains one independently addressable module folder for each of the 30 repositories in the current Godown promotion blueprint. Every module folder is nested under a capability category and contains its own source link, proposed integration boundary, rights/security blockers and acceptance gates.

## What this layout means

- **30 repository folders / 10 categories** are created as OS-AI reference and adapter-contract workspaces.
- Each source repository remains separate and unchanged; this is not a monorepo import, fork transfer or Git-history migration.
- No source code, workflow, asset, secret, dependency or data has been copied or executed.
- Every candidate remains `HOLD`, owner approval `false`, transfer `NOT_TRANSFERRED`.
- The registry is the index: [godown-resource-module-catalog.json](../../../registry/godown-resource-module-catalog.json).
- The original decision blueprint remains authoritative for proposed priorities and legal/security blockers: [Godown 30-resource promotion plan](../../../registry/godown-30-resource-promotion-plan.json).

## Category map

| Category | Repositories |
|---|---:|
| governance-and-first-party | 5 |
| content-and-publishing | 2 |
| research-and-retrieval | 3 |
| agent-and-automation | 5 |
| developer-tooling | 4 |
| design-and-approval | 4 |
| security-and-infrastructure | 3 |
| ai-inference-and-models | 2 |
| media-processing | 1 |
| memory-and-privacy | 1 |
| **Total** | **30** |

## Promotion sequence

1. Pin exact source repository ID, default branch and 40-character source commit SHA.
2. Inspect upstream parent, fork divergence, full tree, submodules and Git LFS.
3. Review actual LICENSE, NOTICE, copyright headers, bundled assets and dependency-level terms.
4. Run dependency/SBOM, vulnerability, secret, malware and workflow security checks in an isolated environment.
5. Review privacy, data handling, external actions, permissions and operational threat model.
6. Check duplicate snapshots and select a narrow destination/interface.
7. Record explicit Owner approval for this exact repository and scope.
8. Implement only a bounded adapter or independently authored capability in the proper destination repository, with tests and a PR.

A valid folder or green catalog validator is **not** license clearance, security approval, runtime integration or permission to copy code.
