# Godown 30-resource module layout

**Status:** Metadata-only module layout; no code transfer or integration approval.

The 30 candidate repositories are represented as separate module folders under ten capability categories. This creates a clear OS-AI navigation and adapter-contract boundary without flattening independent repositories or duplicating upstream source code.

## Folder convention

```text
integrations/godown-resource-modules/
  governance-and-first-party/<repo-slug>/README.md
  content-and-publishing/<repo-slug>/README.md
  research-and-retrieval/<repo-slug>/README.md
  agent-and-automation/<repo-slug>/README.md
  developer-tooling/<repo-slug>/README.md
  design-and-approval/<repo-slug>/README.md
  security-and-infrastructure/<repo-slug>/README.md
  ai-inference-and-models/<repo-slug>/README.md
  media-processing/<repo-slug>/README.md
  memory-and-privacy/<repo-slug>/README.md
```

## Source-of-truth hierarchy

1. Source GitHub repository owns its code, history, branches, workflows, secrets and releases.
2. Private Godown owns candidate intake, source evidence and the original promotion blueprint.
3. This OS-AI layout owns category placement, intended integration boundaries and review-state pointers.
4. Future implementation belongs in the appropriate independent first-party repository after per-resource approval and a scoped PR.

## Hard gates

- No bulk mirroring or whole-repository import.
- No code, assets, workflows, data or secrets copied by this change.
- No automatic execution of imported workflows, agents, plugins, scripts or containers.
- SPDX metadata or root LICENSE presence is not legal clearance.
- No promotion while required reviews are NOT TESTED or rights are blocked.
- Every transfer requires exact source commit, per-resource Owner approval, approved destination paths, test evidence and a PR.

## Verification

```bash
python scripts/validate_godown_resource_module_layout.py
python -m unittest tests.test_godown_resource_module_layout -v
```

The validator checks exact 30-candidate coverage, unique identities, category paths, all module READMEs and HOLD / NOT_TRANSFERRED boundaries. It does not certify external source code or legal rights.
