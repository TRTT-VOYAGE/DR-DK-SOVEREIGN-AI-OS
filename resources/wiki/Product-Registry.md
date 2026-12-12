# Nine-Product Registry

The portfolio is a target architecture. Verify mappings and operational status before calling a product live.

1. DR-DK SOVEREIGN AI OS — TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS (verified).
2. Command Center — TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6- (mapping previously identified; reverify).
3. Learning Journey — TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING- (mapping previously identified; reverify).
4. DK-IDEAS-GODOWN — TRTT-VOYAGE/DK-IDEAS-GODOWN (private; verify access).
5. Private Vault — TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT (security/visibility review required).
6. Video Studio — NOT VERIFIED.
7. DR-DK-NEWS-BLOG — NOT VERIFIED.
8. DK-SHOP — NOT VERIFIED.
9. DK-CHAT-AI — NOT VERIFIED.

Record URL, default branch, visibility, permissions, deployment URL, and verification date for every mapping.

### T-4 blog mapping clarification

The TRTT Voyage blog/publishing capability is present in [TRTT-VOYAGE-ALL-LIVE](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE). This does not verify a separate repository named `DR-DK-NEWS-BLOG`; keep the original NOT VERIFIED status above until the exact repository is found.

## T-4 repository and link verification — 2026-12-04

### Verified repository mappings

| Portfolio role | Repository | Observed visibility | Result |
|---|---|---|---|
| DR-DK SOVEREIGN AI OS | [DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) | Public | VERIFIED — central governance repository |
| Command Center | [TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-) | Public | VERIFIED |
| Learning Journey | [TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-) | Public | VERIFIED |
| DK-IDEAS-GODOWN | [DK-IDEAS-GODOWN](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN) | Private | VERIFIED — preserve private source material |
| Private Vault | [TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT) | **Public** | REPOSITORY EXISTS; SECURITY/VISIBILITY REVIEW REQUIRED. The name and README describe a private workspace, but GitHub metadata reports public. No visibility setting was changed. |

### Blog and profile support repositories

- [TRTT-VOYAGE-ALL-LIVE](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE) is the verified public website/blog/theme source repository. This proves blog capability exists in this repository; it does not prove a separate DR-DK-NEWS-BLOG repository exists.
- [ABU-TAHER](https://github.com/TRTT-VOYAGE/ABU-TAHER) is the public founder-profile repository; it is an ecosystem support repository, not a substitute for one of the nine product roles.

### Unverified product mappings

- Video Studio — NOT VERIFIED. The guessed exact repository TRTT-VOYAGE-VIDEO-STUDIO returned HTTP 404.
- Separate DR-DK-NEWS-BLOG — NOT VERIFIED. The guessed exact repository TRTT-VOYAGE/DR-DK-NEWS-BLOG returned HTTP 404. Use ALL-LIVE only as the currently verified blog source, not as proof of a separate product repo.
- DK-SHOP — NOT VERIFIED. The guessed exact repository TRTT-VOYAGE/DK-SHOP returned HTTP 404.
- DK-CHAT-AI — NOT VERIFIED. The guessed exact repository TRTT-VOYAGE/DK-CHAT-AI returned HTTP 404.

The 404 checks do not prove that no repository exists under a different name. Do not invent URLs, create substitute repositories, or map unrelated forks to these products.

### Additive Wiki and central-link coverage

Seven repositories now contain version-controlled wiki/ documentation folders: OS-AI, Command Center, Learning Journey, DK-IDEAS-GODOWN, Private Vault, TRTT-VOYAGE-ALL-LIVE and ABU-TAHER. Godown and Vault report GitHub native Wiki disabled; the docs are tracked in each repository's wiki/ folder and linked from README. This distinction must be retained.

The central OS-AI link has been added and merged in six ecosystem repositories (Command Center, Learning Journey, Godown, Vault, ALL-LIVE blog source and ABU-TAHER profile). Each of these PRs changed additions only; combined total 148 additions, 0 deletions. The founder profile and blog source are support repositories, not extra product slots.

### Copy / transfer gate

No full repository copy, mirror or bulk snapshot into OS-AI has been performed. Before any copy, classify fork/upstream provenance, license, privacy, secrets and binary assets. The Godown master blueprint explicitly says to capture ideas and reusable patterns, not indiscriminately copy entire repositories. Never copy private Godown/Vault contents into the public OS-AI repository. Record only approved non-sensitive metadata and links unless a separate private destination and explicit transfer scope are confirmed.
