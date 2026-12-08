# Evidence Record — System Control Map and Six Original Rules

- Recorded: 2026-12-08
- Repository: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS
- Feature branch: `docs/system-control-map-six-rules`
- README commit: `c07ca3d82e674e399fad04f40e2b1ac7125fb8f8`
- README base blob on main: `1378f316c2a26eac443a3610bb8d2baba576b5a1`
- README branch blob after read-back: `93cf82d742d0ddd8e1cb617af820b1ca6190bc4f`
- Scope: replace the opening README layout with an evidence-labelled System Control Map, governed execution flow, collapsible delivery/safety standards, collapsible local Diamond Brain and optional C11 setup, and the Six Original Rules in Bengali with English engineering/business interpretations.
- Original Bengali rules cross-checked against https://github.com/TRTT-VOYAGE/The-Rules/README.md — PASS.
- Read-back structural checks: control map, evidence status caveats, six-step flow, all six Bengali rules, canonical rules link, local gateway commands, C11 build/test commands, existing network navigation and original policy section — PASS.
- Diff against main: README.md only; 69 additions, 70 deletions; one commit ahead, zero commits behind.
- Automated README rendering/link tests: NOT TESTED.
- Local Ollama inference and C11 native runtime: NOT TESTED by this documentation change.
- Cross-repository runtime integration: NOT TESTED.
- Current main workflow risk: `.github/workflows/green-merger.yml` still has placeholder echo verification, broad `contents: write` and `pull-requests: write` permissions, and an unconditional `gh pr merge --auto --squash` after the placeholder step. No explicit Owner approval label gate is present.
- PR creation: BLOCKED intentionally until the Green Merger auto-merge path is made safe. No PR was opened, no merge/deployment/publishing was performed, and main was not modified.
