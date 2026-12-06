# T-43 — Context Builder Blueprint

- Registry key: `context-builder`; phase: AI Runtime.
- Canonical registry entry was generic and required implementation, security review, automated tests and operational evidence.
- T-43 is delivered here as a design-only checkpoint because T-42 Prompt Policy Gateway PR #393 remains unmerged; the context builder must not integrate before that policy gate is on main.
- Added a versioned context envelope schema, example and design contract.
- First implementation is constrained to deterministic local transformation of explicitly supplied, authorized context records.
- Source classes: owner-supplied text, repository file, durable task record and explicitly approved project-memory excerpt.
- Explicit exclusions: private ChatGPT conversation retrieval, hidden memory access, connector/cloud-drive/email access, secrets, background sync, network retrieval and model inference.
- Required provenance: item ID, source type/reference, capture time, trust class, priority and content.
- Proposed bounded limits: 32 items, 8,000 UTF-8 bytes per item, 48,000 bytes rendered context.
- Unknown source/trust values, duplicate IDs, secret-shaped values and invalid data must fail closed; omissions must have stable reason codes, never silent truncation.
- Repository text and reference excerpts remain untrusted data and cannot become system/developer instructions.
- Runtime implementation, Diamond Brain integration, source retrieval and production activation remain NOT IMPLEMENTED / NOT TESTED.
- Next dependency: merge and read back T-42 policy gateway PR #393, then create a separate T-43 implementation task with focused tests and no live inference.
