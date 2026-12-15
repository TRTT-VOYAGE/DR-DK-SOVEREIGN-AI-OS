# D1 Operations, Observability and Cost Readiness Contract

**Status:** Design contract only · no production telemetry or backup service enabled
**Scope:** DR-DK SOVEREIGN AI OS repository control-plane and future non-production pilots

## Operating boundary

- Runtime remains disabled by default.
- The current worker is a bounded health-report worker, not a general executor.
- Only inspect/dry-run operations are allowed until a separately approved, repository-scoped PR defines narrower permissions.
- No paid service, hosted database, model API, monitoring subscription or usage commitment is introduced by this document.
- Do not store tokens, private repository names, customer data or unnecessary personal data in public audit artifacts.

## Required privacy-safe event fields

A future execution event may record:
- event ID and schema version;
- work-unit ID;
- repository visibility-safe reference (public repo slug only where public);
- branch and commit SHA;
- actor identity and authorization decision;
- action category and state transition;
- idempotency-key hash, not raw credentials or payload secrets;
- timestamp, duration, attempt number and result category;
- evidence references and error class.

Never record access tokens, private keys, cookies, recovery codes, raw private payloads or customer records.

## Health and alert semantics

A future health report must distinguish:
- `healthy`: named checks ran and passed;
- `degraded`: non-critical checks failed or are stale;
- `blocked`: a permission, policy or integrity stop condition applies;
- `unknown`: required evidence is absent or stale.

A workflow completion or echo step is not application health. Every metric must name its source, observation time, freshness window and failure threshold. No SLO or capacity target is claimed by this design.

## Backup and recovery acceptance

Before any durable production state exists, a future pilot must prove:
1. backup artifact identity, creation time, source SHA/schema version and checksum;
2. restore into an isolated synthetic environment;
3. record-count, ID uniqueness, event-chain and evidence-reference reconciliation;
4. restore failure handling and safe stop behavior;
5. documented recovery owner and manual approval point.

No live customer or private vault data may be used for synthetic restore testing.

## Cost and dependency gate

- Free/native tooling is the default.
- Every proposed external dependency must record maintainer, licence, version pin, purpose, data exposure, fallback and replacement path.
- Paid hosting, API usage, storage, messaging, observability or model inference requires separate explicit Owner approval before configuration or use.
- Cost estimates must identify usage assumptions and are not spend authorization.

## Release stop conditions

Stop before pilot or release if any of the following is true:
- branch protection and required review are not verified;
- registry or execution-contract validation fails;
- test results are absent or stale;
- backup/restore has no reproducible synthetic evidence;
- secrets or private identity details appear in public artifacts;
- a dependency or service requires unapproved payment;
- rollback/stop criteria or Owner approval are missing.

**Disposition:** This document defines acceptance requirements. It does not assert telemetry, backup, restore, monitoring, alerting, production readiness or runtime availability.
