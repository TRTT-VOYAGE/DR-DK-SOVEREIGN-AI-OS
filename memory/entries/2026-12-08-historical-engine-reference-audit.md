# 2026-12-08 — Historical engine repository reference audit

## Read-only checks
GitHub REST repository lookups were attempted for all 12 historical names that did not appear in the current owner-scoped fork:true search. All 12 requests returned HTTP 404. This means not found or inaccessible to the connected identity; it does not prove deletion.

## Engine-map reconciliation
- The langchain adapter reference was updated to TRTT-VOYAGE/TRTT-LANGCHIAN using the matching stable repository ID 1475921272.
- The blog-content, affiliate-operations, and ai-project engine references point to three historical names whose GitHub lookups returned 404. They remain in the engine map as blocked_unverified, with an explicit reference-status marker and no runtime.
- The registry validator now permits a historical engine reference only when it is explicitly blocked_unverified and the historical registry record is marked not_in_current_fork_search.

## Safety
- All affected engine entries remain runtime_enabled=false.
- No repository dispatch, source update, fork write, deployment, publication, or secret operation occurred.
- Access restoration or owner confirmation is required before any of these blocked engine references can be activated.
