# Video Studio Production Operations Runbook

Status: engineering control document. It is not proof of a production deployment. Every live dependency, secret, domain, account, backup, SLO and operational owner must be supplied and independently verified before launch.

## Release principles

1. A green unit-test workflow is necessary but does not prove a production system.
2. A feature branch is not a deployed environment.
3. A migration file is not an applied migration.
4. An injected adapter is not a configured cloud service.
5. A presigned URL is a bearer credential and must be treated as secret material.
6. A render marked successful must have a durable output object and verified provenance.
7. A tenant path parameter is not authorization. Resolve a verified principal and tenant membership on every request.
8. Database row-level security is defense in depth; explicit tenant predicates remain mandatory.
9. Queue claims must be leased, bounded and recoverable after worker loss.
10. Deletion is a lifecycle operation with retries, legal-hold checks and an auditable tombstone.
11. Every production change has an owner, evidence, rollback procedure and verification window.
12. If evidence is absent, mark the control NOT TESTED rather than PASS.

## Environment separation

| Environment | Purpose | Data | External credentials |
|---|---|---|---|
| Local | Fast developer feedback | Synthetic fixtures only | None by default |
| CI | Deterministic contract tests | Synthetic fixtures only | Dedicated test credentials only if essential |
| Staging | Integration and load rehearsal | Synthetic or explicitly approved masked data | Dedicated staging secrets |
| Production | Customer service | Customer data | Production-only managed secrets |

Environment invariants:
- Production database credentials must never be copied into local files or CI logs.
- Staging buckets must not share write credentials with production buckets.
- The identity issuer must be pinned per environment.
- CORS origins must be explicit, HTTPS-only and environment-specific.
- Webhook destination allowlists must be configured separately per environment.
- Render worker images must be immutable and promoted by digest.
- KMS key references must be distinct for media encryption, identity pseudonymization and audit pseudonymization.
- Production signing keys must not be stored in repository files, environment dumps or issue comments.
- Test data must not contain live access tokens, private URLs or customer media.
- Logs must not include passwords, raw tokens, media URLs, prompts, captions or raw request bodies.

## Pre-deployment gates

### Source and supply chain
- [ ] Confirm the target PR head SHA and the exact code that CI tested.
- [ ] Review the complete PR diff, not only the PR description.
- [ ] Confirm no generated dependency lockfile drift is unexplained.
- [ ] Confirm package versions are pinned or constrained by repository policy.
- [ ] Run dependency vulnerability scanning.
- [ ] Run secret scanning against the full branch diff.
- [ ] Confirm no private keys, provider credentials or real user data are committed.
- [ ] Confirm license obligations for codecs, fonts, templates and media dependencies.
- [ ] Confirm container images are pinned by digest.
- [ ] Confirm runtime images contain no unnecessary compilers or debug shells.
- [ ] Confirm worker images are signed and provenance is retained.
- [ ] Confirm the build is reproducible or deviations are documented.
- [ ] Confirm the deployment artifact is traceable to a reviewed commit SHA.
- [ ] Confirm the branch is not force-updated after final review without re-review.
- [ ] Confirm every new migration has a matching rollback or forward-repair procedure.

### Database
- [ ] Provision a dedicated database and least-privilege application role.
- [ ] Require TLS for database connections.
- [ ] Confirm pool size and connection limits match deployment capacity.
- [ ] Configure statement timeout and idle transaction timeout.
- [ ] Review migrations 001 through 009 in order.
- [ ] Apply migrations using a dedicated migration role.
- [ ] Confirm application roles cannot bypass RLS.
- [ ] Confirm FORCE ROW LEVEL SECURITY is enabled on tenant tables.
- [ ] Confirm app.tenant_id is transaction-local and derived from a verified principal.
- [ ] Confirm explicit tenant predicates exist in every tenant-scoped query.
- [ ] Confirm indexes support claim, pagination and cleanup queries.
- [ ] Confirm foreign keys and delete cascades match the retention model.
- [ ] Confirm migration locks and deployment windows are understood.
- [ ] Confirm schema drift is checked before release.
- [ ] Complete a restore rehearsal against a disposable environment.
- [ ] Confirm database backups are encrypted and have retention controls.
- [ ] Confirm point-in-time recovery is enabled where required.
- [ ] Measure restore RPO and RTO; do not assume them.
- [ ] Confirm audit tables reject ordinary UPDATE and DELETE.
- [ ] Monitor privileged DBA access separately.

### Identity and account security
- [ ] Configure the production identity issuer over HTTPS.
- [ ] Configure the identity email sender and verify domain authentication.
- [ ] Configure password hashing with a reviewed Argon2id implementation.
- [ ] Configure rate-limit HMAC keys through a secret manager.
- [ ] Configure a separate audit pseudonymization key.
- [ ] Configure key rotation and overlapping verification windows.
- [ ] Confirm password reset tokens are random, single-use, hashed at rest and short-lived.
- [ ] Confirm session tokens are opaque, high entropy, hashed at rest and revocable.
- [ ] Confirm password changes revoke active sessions transactionally.
- [ ] Confirm account deactivation revokes active sessions transactionally.
- [ ] Confirm email verification is single-use and expiry checked in the database transaction.
- [ ] Confirm reset completion and session revocation share one transaction.
- [ ] Confirm browser cookie flags, CSRF defenses and same-site policy.
- [ ] Confirm MFA requirements for tenant administrators.
- [ ] Confirm account recovery and support-assisted recovery procedures.
- [ ] Confirm email enumeration responses are generic.
- [ ] Confirm login, registration and reset rate limits have operational alerting.
- [ ] Confirm account lockout cannot be abused as a denial-of-service vector.
- [ ] Confirm session inventory and owner-scoped revocation are authorized.
- [ ] Confirm identity audit events exclude raw email addresses and tokens.

### Media ingestion and storage
- [ ] Create private buckets with public access blocked.
- [ ] Enable server-side encryption using the approved KMS key.
- [ ] Enforce TLS-only bucket policies.
- [ ] Verify object versioning or an equivalent recovery strategy.
- [ ] Verify multipart upload lifecycle cleanup for abandoned sessions.
- [ ] Verify upload size and part-count limits at API and storage layers.
- [ ] Verify private object keys are generated by the server.
- [ ] Verify user filenames are metadata only and never become storage paths.
- [ ] Verify content type is not trusted as a file signature.
- [ ] Verify the server computes the stored object's SHA-256 digest.
- [ ] Verify the malware scanner fails closed when required.
- [ ] Verify the media probe is isolated from the web API process.
- [ ] Verify unsupported or dangerous containers are quarantined.
- [ ] Verify MIME/signature mismatches are quarantined.
- [ ] Verify quarantine objects are inaccessible to users and render workers.
- [ ] Verify quarantine retention and review ownership.
- [ ] Verify EXIF and sensitive metadata stripping policy.
- [ ] Verify object downloads use short-lived signed URLs.
- [ ] Verify signed URLs are not written to logs, audit records or analytics.
- [ ] Verify deletion retries and reconciliation after storage failures.
- [ ] Verify legal holds override automatic deletion.
- [ ] Verify storage inventory reconciles with database metadata.

### Render workers and queues
- [ ] Build workers from a pinned, reviewed image.
- [ ] Run workers with non-root identities.
- [ ] Apply CPU, memory, GPU and ephemeral-storage limits.
- [ ] Keep workers in a private network without public inbound access.
- [ ] Restrict worker egress to required storage, database and telemetry endpoints.
- [ ] Ensure render payloads contain immutable timeline snapshots.
- [ ] Ensure source assets are referenced by IDs and checksums, not public URLs.
- [ ] Ensure job claims use an atomic claim with SKIP LOCKED or equivalent.
- [ ] Ensure lease heartbeat cannot move progress backwards.
- [ ] Ensure completion requires a current worker lease.
- [ ] Ensure retries classify deterministic and transient errors separately.
- [ ] Ensure retry attempts are bounded.
- [ ] Ensure dead-letter jobs have a support workflow.
- [ ] Ensure cancellation stops processing and schedules cleanup.
- [ ] Ensure output publication verifies bytes after copy.
- [ ] Ensure output provenance manifests are retained with the artifact.
- [ ] Ensure worker routing uses trusted capability reports.
- [ ] Ensure worker capacity leases expire and are reconciled.
- [ ] Ensure graceful shutdown drains active work within a bounded deadline.
- [ ] Ensure queue age, failure ratio and expired leases are monitored.

## Deployment sequence

1. Announce the change window and name the incident commander.
2. Verify the approved commit SHA and artifact digest.
3. Verify current database backup freshness.
4. Verify rollback artifacts and previous worker image digests.
5. Apply additive database migrations using the migration role.
6. Verify migration completion and schema version.
7. Deploy API instances with readiness gates enabled.
8. Verify liveness and readiness endpoints.
9. Deploy the media security scanner and probe adapters.
10. Verify scanner health and quarantine read/write permissions.
11. Deploy render workers with a conservative concurrency ceiling.
12. Verify worker capability reports and capacity leases.
13. Run a synthetic tenant/project/media upload.
14. Verify stored checksum, scanner verdict and asset promotion.
15. Run a synthetic render with a small deterministic fixture.
16. Verify output bytes, provenance manifest and download authorization.
17. Run cancellation and cleanup rehearsal.
18. Run tenant-isolation negative tests.
19. Verify dashboards and alerts receive expected events.
20. Keep rollout at a small traffic percentage until the observation window passes.
21. Increase traffic only after queue age, error rate and storage integrity remain within SLO.
22. Record deployment SHA, image digests, migration version and operator approval.

## Rollback sequence

- Stop new render submissions before draining workers.
- Keep existing output objects and project records intact.
- Route new API traffic to the last known-good deployment.
- Do not reverse destructive schema changes blindly.
- Prefer a forward repair when the migration has already accepted production writes.
- Pause webhook delivery if signature or endpoint validation regresses.
- Pause media promotion if scanning or probing becomes unavailable.
- Keep quarantined objects private during rollback.
- Preserve audit and webhook delivery records.
- Reconcile in-flight uploads and render leases after rollback.
- Verify no active job references an output object that was removed.
- Re-run tenant isolation and authentication smoke tests.
- Record incident timeline and customer impact.
- Do not mark the incident resolved until queues, uploads and deletion retries are reconciled.

## Incident playbooks

### Malware scanner unavailable
1. Confirm scanner health and last successful scan timestamp.
2. Stop new asset promotion if scanning is mandatory.
3. Keep uploads in a non-user-visible pending state.
4. Do not treat scanner timeout as a clean verdict.
5. Check scanner queue depth and resource pressure.
6. Verify the scanner can still read private quarantine objects.
7. Restore scanner capacity or roll back the scanner image.
8. Reprocess pending uploads with idempotent inspection IDs.
9. Verify all promoted assets have a clean verdict.
10. Record the incident and retain scanner evidence.

### Storage checksum mismatch
1. Stop promotion for the affected upload.
2. Keep the asset unavailable.
3. Compare client declaration, storage HEAD metadata and server-computed digest.
4. Check multipart completion response and provider request IDs.
5. Check whether a proxy, client retry or multipart ordering caused corruption.
6. Preserve the suspect object in quarantine when investigation requires it.
7. Never rewrite the expected checksum to match stored bytes.
8. Release or reconcile quota reservations.
9. Retry only after a new upload has been verified.
10. Record a high-severity integrity finding.

### Render worker lease storm
1. Check worker heartbeat freshness and queue claim rates.
2. Check database pool exhaustion and lock wait times.
3. Check CPU, memory, GPU and temporary storage saturation.
4. Reduce new worker claims before increasing database capacity.
5. Run bounded expired-lease recovery.
6. Confirm recovered jobs do not exceed max attempts.
7. Verify idempotent output publication prevents duplicate final artifacts.
8. Review worker image and recent deployment changes.
9. Restore capacity gradually.
10. Verify queue age and failure ratio return within SLO.

### Webhook delivery storm
1. Check endpoint response status distribution and attempt counts.
2. Confirm destination host remains on the allowlist.
3. Pause the affected endpoint rather than disabling tenant isolation.
4. Verify redirects are not followed and DNS policy is enforced by transport.
5. Check remote 429 and 5xx responses.
6. Confirm retry backoff and maximum attempts.
7. Move exhausted deliveries to dead-letter with normalized error codes.
8. Do not log webhook signing secrets or full payloads.
9. Re-enable delivery after endpoint owner confirmation.
10. Replay only with stable event IDs and consumer deduplication.

### Tenant isolation alert
1. Treat any cross-tenant read or write as a security incident.
2. Stop the affected route or worker operation.
3. Preserve request ID, commit SHA and sanitized event metadata.
4. Do not copy customer media into incident tickets.
5. Verify verified principal, membership resolver and action permission.
6. Verify transaction-local RLS context and explicit tenant predicates.
7. Reproduce with synthetic tenants in an isolated environment.
8. Rotate any credentials plausibly exposed by the incident.
9. Review access logs and privileged database activity.
10. Resume only after an independent security review.

## Observability and SLO definitions

| Signal | Measurement | Alert condition | First response |
|---|---|---|---|
| API availability | Successful requests / eligible requests | Below approved SLO window | Check readiness and dependency health |
| API latency | p50, p95 and p99 by route class | p95 exceeds route budget | Inspect database and downstream latency |
| Upload completion | Completed uploads / initiated uploads | Sustained drop from baseline | Inspect storage, quota and multipart errors |
| Media scan delay | Time from upload completion to clean verdict | Pending age exceeds policy | Inspect scanner capacity |
| Render queue age | Age of oldest queued job | Exceeds queue-age budget | Inspect worker capacity and lease churn |
| Render success ratio | Succeeded / completed jobs | Below target window | Group by normalized error code |
| Worker lease expiry | Expired leases per interval | Above zero baseline | Inspect worker health and database |
| Output integrity | Verified outputs / audited outputs | Any mismatch | Quarantine and investigate |
| Webhook delivery | Delivered / attempted deliveries | Retry storm or dead-letter spike | Inspect endpoint health |
| Storage deletion lag | Age of deleting tombstones | Exceeds cleanup SLO | Run bounded reconciler |
| Database pool use | Active and waiting connections | Saturation or long waits | Inspect transaction duration |
| Tenant isolation | Cross-tenant denied/accepted events | Any accepted cross-tenant request | Declare security incident |

Metric cardinality rules:
- Use route templates, not raw paths containing tenant or project IDs.
- Use normalized error codes, not exception messages.
- Do not label metrics with email, user ID, tenant ID, project ID or asset ID.
- Do not use filenames, object keys, prompts, captions or signed URLs as labels.
- Cap the number of registered metrics and label combinations.
- Keep detailed identifiers in access-controlled traces only when approved.
- Apply retention and access controls to logs, metrics and traces independently.

## Backup and disaster recovery

- Database backups must be encrypted at rest and in transit.
- Object storage recovery must include versioning or an equivalent restore path.
- KMS key backup and recovery must be tested separately from data backups.
- Audit-log retention must account for legal and contractual obligations.
- Backup inventory must record timestamp, scope, checksum and restore status.
- A successful backup job is not a successful restore test.
- Restore rehearsals must use isolated infrastructure.
- Restore tests must verify projects, assets, render jobs and tenant memberships.
- Restore tests must verify object metadata and actual object checksums.
- Restore tests must verify deleted or quarantined assets do not become publicly visible.
- Restore tests must verify webhook delivery idempotency after recovery.
- RPO and RTO targets must be approved by product and operations owners.
- The incident commander must have an offline copy of the recovery procedure.
- A restore must not reuse expired signed URLs or old browser sessions.

## Evidence record template

For every release, record:
- Release identifier:
- Approved pull request:
- Source commit SHA:
- Build artifact digest:
- API image digest:
- Worker image digest:
- Migration version:
- Deployment environment:
- Operator:
- Reviewer:
- Start and completion timestamps:
- Health-check result:
- Synthetic upload result:
- Synthetic render result:
- Tenant-isolation result:
- Backup freshness:
- Rollback artifact:
- Outstanding NOT TESTED controls:
- Explicit owner approval:
- Post-deployment observation window:
- Incident or rollback reference:

## Current evidence boundary

The current repository work adds testable contracts and adapters for identity, media inspection, render submission, worker supervision, capacity, provenance, webhook delivery, retention and export validation. Repository CI is the evidence source for automated tests. Live database migrations, KMS provisioning, object storage, scanner infrastructure, worker fleet, email delivery, webhook endpoints, backups, load tests and production deployment remain NOT TESTED until independently executed and recorded.
