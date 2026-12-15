# ClientFlow Factory Integration — DR-DK SOVEREIGN AI OS Blueprint

**Status:** BLUEPRINT READY · OWNER REVIEW REQUIRED · RUNTIME DISABLED  
**Owner:** Abu Taher · TRTT-VOYAGE  
**Prepared:** 2026-12-15  
**Product source of truth:** `TRTT-VOYAGE/TRTT-CLIENTFLOW`

> HUMAN LEADS. AI ASSISTS. GITHUB PROVES.

## 1. Purpose

Define the safe engineering-factory relationship between DR-DK SOVEREIGN AI OS and the independent ClientFlow product. The repositories are one coordinated program with separate ownership boundaries.

- ClientFlow owns its application, customer data, domain behavior, database, migrations, environments and release.
- OS-AI owns repository intake, task routing, quality contracts, approved test orchestration, evidence manifests and PR preparation.
- OS-AI is not a runtime dependency of ClientFlow and must never become the customer-data store.
- This blueprint applies only to the explicitly Owner-authorized ClientFlow + OS-AI workstream. It does not authorize writes to other portfolio repositories or private-repository discovery.

## 2. Current baseline

### OS-AI
- Repository identity and default branch were verified from GitHub metadata.
- `AGENTS.md` declares this repository the governed engineering factory for ClientFlow.
- `governance/contracts/trigger-execution-reliability.contract.json` is a design contract with `runtime_enabled: false`.
- Its current default operations are `inspect` and `dry_run`; no automatic merge, default-branch write, publish or deploy is allowed.
- `governance/registry/engine-map.json` already defines repository descriptors, product jobs, artifact manifests, approval gates and release records.
- Existing D1 remediation is merged, but that does not prove a production PR executor or scheduler exists.

### ClientFlow
- The product repository has a static front-end, browser-local CRM preview data, SQL schema and a tenant-hardening migration.
- A set of Node built-in tests and static SQL contract tests exists; execution was not performed during this blueprint preparation.
- The live Supabase project, applied migration state, auth provider, production data layer and production deployment were not verified.
- ClientFlow remains responsible for product and customer data.

## 3. Integration topology

```text
Owner instruction
      |
      v
DR-DK OS — task intake / policy / registry / evidence
      |                         ^
      | product_job             | artifact_manifest / test evidence
      v                         |
ClientFlow — product source of truth
      |
      +-- UI and domain behavior
      +-- database schema and migrations
      +-- customer data (never exported to OS-AI)
      +-- product release and operations
```

The arrow represents a proposed contract boundary, not a live network connection.

## 4. Contract responsibilities

| Contract | Producer | Consumer | Data boundary |
|---|---|---|---|
| `repository_descriptor` v1 | OS-AI registry | task intake / evidence | Public repository metadata only |
| `product_job` v1 | Owner / approved intake | OS-AI and ClientFlow task context | Requirements, scope, synthetic fixtures, no customer records |
| `artifact_manifest` v1 | ClientFlow checks/build | OS-AI evidence ledger | Commit, file paths, checksums, test result references; no secrets |
| `approval_gate` v1 | Owner | OS-AI policy gate | Explicit action, repository, environment, expiry and approver |
| `release_record` v1 | ClientFlow release process | OS-AI read-only evidence view | Public release/deployment reference after Owner approval |

Before implementation, each schema must be validated and versioned. Unknown fields are rejected or safely ignored according to a documented compatibility policy. No free-form command execution is accepted through these contracts.

## 5. Allowed operations — initial phase

- Read approved public repository metadata and source files.
- Validate JSON contracts, registry records and dependency DAGs.
- Run safe static checks and tests only in an isolated, approved environment.
- Produce a task plan, evidence manifest and reviewable feature-branch PR.
- Read back PR and workflow state.

## 6. Forbidden operations — initial phase

- Read or transmit ClientFlow customer data, PII, production exports, secrets or session tokens.
- Write to ClientFlow default branch or any other repository default branch.
- Automatically merge, release, deploy, publish, provision infrastructure or change repository settings.
- Apply database migrations to a live project or mutate production records.
- Invoke paid APIs, cloud inference, billing gateways or external services without separate Owner approval.
- Treat a README, registry row, mock, test fixture or workflow file as proof of live integration.

## 7. Work-unit lifecycle

`INTAKE → INSPECT → CONTRACT VALIDATION → PLAN → OWNER AUTHORIZATION → FEATURE BRANCH → IMPLEMENT → TEST → PR → READ-BACK → OWNER MERGE → POST-MERGE VERIFY`

Each work unit must include:
- Stable ID and idempotency key.
- Owning repository and exact base/head commit.
- Scope, dependencies, risk tier and acceptance criteria.
- Allowed operations and explicit forbidden operations.
- Test command, exit code and evidence reference.
- Owner approval reference for protected actions.
- Final state: planned, inspected, implemented, tested, pr_ready, merged, verified or blocked.

Unknown dependencies block the work unit. Duplicate idempotency keys must not create duplicate side effects. Retries are bounded and non-retryable for permission, policy, ownership, validation and conflict failures.

## 8. Safety and privacy requirements

1. Keep runtime disabled until the executor threat model, permissions matrix, audit trail and failure-recovery tests are approved.
2. Use GitHub App least privilege if a future executor is separately authorized; do not introduce broad write-all credentials or personal access tokens.
3. Keep secret values outside repository metadata, task payloads, logs and evidence manifests.
4. Use synthetic fixtures for all integration tests.
5. Require repository allowlists, branch allowlists, path scope, immutable base SHA checks and diff-size limits.
6. Reject untrusted commands, unknown repository identities, stale leases, private-data detections and unverified dependency edges.
7. Keep deployment, publishing, billing, permission changes and destructive operations behind explicit Owner approval.

## 9. Implementation phases and acceptance

| Phase | Deliverable | Acceptance evidence | Status |
|---|---|---|---|
| OS-01 | ClientFlow product descriptor and contract mapping | Schema validation, repository ID/visibility/default branch read-back | TODO |
| OS-02 | Product-job and artifact-manifest fixtures | Positive/negative JSON fixtures; no PII/secret fields | TODO |
| OS-03 | Read-only ClientFlow inspection adapter | Allowlist tests, no write scopes, deterministic evidence output | TODO |
| OS-04 | Cross-repository dependency graph | DAG validation, cycle detection, unknown edge remains UNKNOWN | TODO |
| OS-05 | PR preparation workflow | Feature branch + PR metadata; no merge/default-branch write | BLOCKED until policy/permission review |
| OS-06 | Test evidence collection | Exact command, exit code, commit SHA and artifact reference | TODO |
| OS-07 | Approval gate | Protected actions denied without valid Owner approval | TODO |
| OS-08 | Recovery and audit | Idempotency, bounded retry, stale worker rejection, append-only checkpoints | TODO |
| OS-09 | Runtime admission review | Threat model, least-privilege review, synthetic integration tests and Owner approval | BLOCKED |

## 10. Programme consistency

TheRules is the canonical source for programme-wide trigger targets and portfolio privacy rules. The current OS-AI `AGENTS.md` says 100,000 meaningful triggers, while the current TheRules README describes a 1,000,000-trigger target. Treat the TheRules target as authoritative and reconcile the stale repository-local wording through a separate reviewed change; do not invent progress or allocations.

The Spider Web may expose only approved public repository metadata. Private repository names, URLs, source, relationships and identifying counts must never enter public registries, diagrams or evidence reports.

## 11. Current conclusion

**Implemented:** repository metadata and contract definitions exist.  
**Partial:** registry/engine-map and reliability design contracts provide a starting point.  
**Not implemented / not verified:** live adapter, runtime executor, cross-repository dispatch, production API, customer-data integration, automated production deployment and real-time monitoring.

No runtime activation is requested by this blueprint.

---

**HUMAN LEADS. AI ASSISTS. GITHUB PROVES.**
