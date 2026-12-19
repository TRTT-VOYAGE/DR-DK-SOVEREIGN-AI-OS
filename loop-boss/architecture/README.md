# Architecture — Part 01

Own the LOOP BOSS component map, six-hub topology, source-of-truth boundaries and decision records. Keep the 12 internal parts distinct from the six operating hubs.

| Hub | Canonical repository | Responsibility |
|---|---|---|
| Factory / LOOP BOSS | `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` | Orchestration and engineering control plane |
| Governance | `TRTT-VOYAGE/TheRules` | Constitution and authorization |
| CRM Product | `TRTT-VOYAGE/TRTT-CLIENTFLOW` | CRM product logic and workflows |
| Discovery | `TRTT-VOYAGE/GitHub-SEO-Spider-Web-` | Public discovery and navigation |
| Publishing | `TRTT-VOYAGE/TRTT-Voyage-Publishing-Website` | Editorial and publishing product |
| Presentation | `TRTT-VOYAGE/TRTTVOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER` | Theme and visual presentation |

**Unresolved source discrepancy:** `docs/architecture/SIX-HUB-FACTORY-INTERFACE-2026-12-18.md` names `TRTT-VOYAGE-DISCOVERY-HUB` for Discovery, while the parent LOOP BOSS contract names `GitHub-SEO-Spider-Web-`. This identity remains NOT VERIFIED; reconcile before dispatch. The table follows the parent contract only.

Product repositories own their own code, data, runtime and releases. A portfolio link is not a technical dependency.

## Connected topology artifacts
- [Six-hub machine-readable map](./six-hub-system-map.json)
- [Six-hub Mermaid map](./six-hub-system-map.mmd)
- [Offline validator](./validate_six_hub_map.py)
- [Deterministic test](../tests/test_six_hub_map.py)

The six operating hubs are distinct from the internal LOOP BOSS execution components. Discovery routing remains HOLD until the canonical repository discrepancy is resolved by the Owner.
