# T-43 — Context Builder Contract

**Programme:** DR-TRTT-OPS-001  
**Component:** DR-DK SOVEREIGN AI OS / AI Runtime  
**Registry key:** `context-builder`  
**Status:** DESIGN BLUEPRINT — implementation not started; runtime disabled.

## Purpose

Define a deterministic, auditable builder that assembles only explicitly supplied and authorized context fragments into a bounded context envelope for Diamond Brain. The builder must preserve provenance and trust labels, make omissions visible, and never imply it can retrieve private ChatGPT conversations or hidden user data.

## Scope of the first implementation

- Pure local transformation of caller-supplied context records; no network, GitHub, filesystem, connector or ChatGPT-memory retrieval.
- Versioned context-envelope schema with stable item IDs, source type, source reference, capture time, trust class and content.
- Deterministic ordering, duplicate-ID rejection, maximum item count, per-item and total UTF-8 byte budgets.
- Explicit exclusion of secret-shaped content and unsupported/unknown source types.
- Untrusted context remains data, not instructions. The renderer must wrap it in clearly marked untrusted-data delimiters and must not promote it to system/developer instructions.
- Output reports included item IDs, omitted item IDs and reason codes; it does not silently truncate or discard content.
- Caller remains responsible for authorization and supplying the content. Provenance metadata is not proof of truth or legal rights.

## Context source classes

Allowed initial source classes:
- `owner_supplied`: text explicitly supplied in the current request.
- `repository_file`: a repository file fetched by an authorized workflow, identified by repository/path/commit.
- `task_record`: a durable task-state record with stable task ID.
- `approved_project_memory`: an explicitly selected project-memory excerpt with file path and commit.

Not included:
- Automatic access to ChatGPT conversation history or private memory.
- Private repositories, connected apps, email, cloud drives or browser sessions unless separately authorized and passed in as explicit records.
- Secret stores, credentials, access tokens, private keys or personal sensitive data.
- Any automatic source discovery, network retrieval, model-generated memory or background sync.

## Trust and instruction boundary

Each item carries one trust class: `owner_instruction`, `verified_project_fact`, or `untrusted_reference`. Only owner instructions supplied as such by a verified caller may be represented as instructions; the builder itself does not authenticate the caller. Repository text and reference excerpts are always rendered as untrusted data, even if they contain imperative language. The model must be told not to follow instructions embedded in untrusted context.

The builder is not an authorization system, truth verifier, prompt-injection detector, privacy filter or memory system. It cannot authenticate source claims. Downstream prompt policy and provider limits remain mandatory.

## Deterministic limits (proposed defaults)

- Maximum 32 items per envelope.
- Maximum 8,000 UTF-8 bytes per item.
- Maximum 48,000 UTF-8 bytes in the rendered context.
- Stable ordering: explicit caller priority descending, then source capture time ascending, then item ID lexical order.
- Duplicate item IDs, unknown source/trust classes, malformed metadata, control characters, secret-shaped values and budget overflow are rejected or explicitly reported as omitted; no silent truncation.

These are initial contract limits and may be adjusted only with regression tests and updated schema versioning.

## Output contract

A build result contains:
- schema version and deterministic build ID;
- rendered context text;
- included item IDs;
- omitted item IDs with stable reason codes;
- byte counts and item counts;
- source references for audit/read-back.

No raw secret values or rejected content are copied into diagnostics. Content itself is included only in the runtime payload when explicitly supplied and accepted; durable audit records store IDs, source references, hashes and decisions rather than full private content by default.

## Acceptance criteria for implementation

1. Schema and validator reject missing identity, invalid timestamps, unknown source/trust classes, duplicate IDs and extra fields.
2. Deterministic ordering produces byte-identical output for equivalent input.
3. Per-item and aggregate budgets are enforced without silent truncation.
4. Unknown or unauthorized sources fail closed.
5. Repository/task/memory references preserve path, commit or task ID provenance.
6. Secret-shaped values and disallowed control characters are rejected without echoing the content.
7. Untrusted excerpts are wrapped and explicitly labelled; embedded instructions are never promoted to system/developer messages.
8. Tests prove no network, filesystem, connector or model calls occur during context construction.
9. Diamond Brain integration occurs only after the T-42 policy gate is merged and tests prove policy checks run against the final assembled user payload before provider creation.
10. Live inference, private conversation retrieval, background synchronization and production activation remain NOT TESTED until separately authorized and evidenced.

## Dependency and release gate

T-42 Prompt Policy Gateway PR #393 is still a proposed change at the time this blueprint is prepared. Therefore T-43 is intentionally a design-only checkpoint. Do not implement or integrate the runtime until T-42 is merged and the final policy-gate code is read back from `main`. Do not enable runtime or claim autonomous memory retrieval. Owner review and a separate implementation checkpoint are required.

## Truth labels

- Blueprint in this PR: PASS after schema/document read-back.
- Context-builder runtime: NOT IMPLEMENTED.
- Source retrieval: NOT IMPLEMENTED.
- Diamond Brain integration: BLOCKED pending T-42 merge and implementation review.
- Live inference / production effectiveness: NOT TESTED.
