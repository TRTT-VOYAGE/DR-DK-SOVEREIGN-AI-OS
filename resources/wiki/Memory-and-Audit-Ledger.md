# Memory and Audit Ledger

The repository has several distinct memory/evidence layers. Do not describe them as one fully synchronized memory system.

## 1. Repository memory (Git)

Record substantive project decisions and completed work as dated, append-only Markdown/JSON entries. Include task ID, UTC timestamp, request/scope, repositories/branches, changed paths, commit SHAs, PR URLs/states, checks, merge SHA if any, deployment evidence if any, blockers, and Owner decisions.

Correct mistakes with a new correction entry referencing the old record; never silently rewrite history. Keep central and local references where applicable. Do not store passwords, tokens, private keys, raw prompts, completions, or sensitive personal data in public records.

## 2. Compute evidence (local SQLite)

`engine/compute/telemetry.py` provides:
- `EvidenceLedger`: process-local, in-memory metadata.
- `SQLiteEvidenceLedger`: opt-in, durable local metadata storage when the caller supplies an explicit filesystem path.

The SQLite schema is fixed to `EvidenceRecord` fields: identifiers, policy/route/status codes, UTC timestamp, latency/cost metadata and accelerator evidence flags. It has no arbitrary prompt, completion, file-content or credential fields. The implementation rejects duplicate event IDs and installs triggers against row updates/deletes.

The SQLite store is local to the host where it is created. It is not automatically synchronized with GitHub or the cloud memory backend. Append-only triggers are application-level safeguards, not protection against an administrator replacing or deleting the database file. Backup, encryption-at-rest and replication need separate security review.

## 3. Sovereign Cloud Memory (Owner-authenticated service)

The repository contains a separate static Owner Console and Supabase Edge Function backed by private database tables. It supports Owner-authenticated list/get/upsert/archive/audit operations with versioned records. The browser does not access the private schema directly; service-role operations remain server-side.

This service is distinct from ChatGPT's built-in Memory and from the compute SQLite ledger. Its presence in the repository is not proof that the Pages console, Auth redirects, Edge Function and database are deployed and connected. Verify an authenticated Owner request before reporting it live. Never place service-role credentials in source.

## 4. Verification language

- **PASS:** the named check ran and evidence was read back.
- **NOT TESTED:** the check was not run.
- **NOT VERIFIED:** evidence is unavailable or insufficient.
- **BLOCKED:** a dependency or permission prevents progress.
- **WAITING FOR OWNER:** an explicit Owner decision is required.

Before continuing work, read the relevant repository record. Chat history may be incomplete; repository records are durable project artifacts, but they do not prove every historical chat or external account has been imported.
