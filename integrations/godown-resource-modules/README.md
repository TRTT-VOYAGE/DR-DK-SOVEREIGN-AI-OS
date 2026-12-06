# Godown resource modules — metadata-only intake

One independently addressable module folder is provided for each of the 30 repositories in the current Godown promotion blueprint. Every module is nested under a capability category and records its source, proposed integration boundary, rights/security blockers and acceptance gates.

- 30 repository folders across 10 categories.
- Source repositories remain separate and unchanged; no code, workflows, assets, secrets, dependencies or data were copied or executed.
- All candidates remain HOLD; owner approval=false; transfer=NOT_TRANSFERRED.
- Central index: [module catalog](../../registry/godown-resource-module-catalog.json).
- Bangla capability and use map: [30-resource usage map](../../docs/GODOWN-30-RESOURCE-USAGE-BN.md).
- Searchable UI: [Bangla resource dashboard](../../navigation/godown-resource-usage.html).
- Machine-readable, source-SHA-pinned routing map: [godown-resource-usage-map.json](../../registry/godown-resource-usage-map.json).
- Task router: run `python scripts/godown_resource_router.py --query "ওয়েব রিসার্চ"` from repository root; it returns reference routes only and never executes upstream code.
- Source decision blueprint: [30-resource promotion plan](../../registry/godown-30-resource-promotion-plan.json).

| Category | Count |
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

Before implementation, pin the exact source SHA; inspect upstream divergence, full license/NOTICE/asset provenance, dependencies/SBOM, security/workflows/secrets, privacy, duplicates and destination. Obtain explicit per-resource Owner approval. A folder or passing catalog check is not legal clearance or permission to copy code.
