# T-43 — Context Builder Blueprint

- Registry key: `context-builder`; phase: AI Runtime.
- Added a versioned context envelope schema, example and design contract, plus focused contract tests.
- T-42 Prompt Policy Gateway PR #393 is MERGED at `080b82c67375f2dcde1527e019218bf30f4f543b`; T-43 remains a design-only checkpoint in this PR.
- First implementation is constrained to deterministic local transformation of explicitly supplied, authorized context records.
- Source classes: owner-supplied text, repository file, durable task record and explicitly approved project-memory excerpt.
- Explicit exclusions: private ChatGPT conversation retrieval, hidden memory access, connector/cloud-drive/email access, secrets, background sync, network retrieval and model inference.
- Required provenance: item ID, source type/reference, capture time, trust class, priority and content.
- Proposed bounded limits: 32 items, 8,000 UTF-8 bytes per item, 48,000 bytes rendered context.
- Unknown source/trust values, duplicate IDs, secret-shaped values and invalid data must fail closed; omissions must have stable reason codes, never silent truncation.
- Repository text and reference excerpts remain untrusted data and cannot become system/developer instructions.
- Contract tests validate schema declarations, example provenance, source/trust allowlists, limits and explicit non-access boundaries.
- Runtime implementation, Diamond Brain integration, source retrieval and production activation remain NOT IMPLEMENTED / NOT TESTED.
- Next: a separate implementation checkpoint must build the deterministic assembler and prove T-42 checks the final assembled payload before provider creation.
