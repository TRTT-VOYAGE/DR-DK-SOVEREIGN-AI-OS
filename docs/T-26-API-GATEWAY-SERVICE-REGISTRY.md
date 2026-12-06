# T-26 — API Gateway & Service Registry Blueprint

- **Project:** DR-DK SOVEREIGN AI OS
- **Project ID:** DR-TRTT-OPS-001
- **Trigger:** T-26
- **Contract:** DRDK-GW-001
- **Version:** 1.0 (design proposal)
- **Status:** DRAFT / HOLD
- **Evidence level:** E2 — documentary design; no live gateway or registry verification
- **Owner authority:** DIAMOND RAJA
- **Runtime:** disabled
- **Enrollment:** not enrolled

> This is a documentation-only architecture proposal. It does not create, configure, expose, or activate an API gateway, service registry, service-discovery mechanism, endpoint, credential, network route, or runtime.

## 1. Mission

Define a controlled north-south API gateway boundary and a governed service registry for DR-DK OS. The gateway is the policy enforcement point for approved API traffic. The registry is the authoritative catalogue of service identity, ownership, contract version, health policy, data classification, and permitted discovery metadata.

The gateway and registry are separate responsibilities:

- **Gateway:** validates and enforces traffic policy at request time.
- **Service registry:** describes which services exist, who owns them, what contract they expose, and whether they are eligible for discovery.
- **Governance:** approves registration, route exposure, scope, and lifecycle changes.
- **Evidence ledger:** records verifiable changes and review outcomes.

A registry entry is not permission to call a service. A gateway route is not permission to perform every action exposed by that service.

## 2. Scope and non-goals

### In scope

- Gateway responsibilities and trust boundaries
- Service identity and registration lifecycle
- Service discovery and route eligibility
- Authentication and authorization enforcement
- Request/response policy and schema compatibility
- Health, readiness, and dependency signals
- Rate limits, quotas, circuit breakers, and timeouts
- Versioning, deprecation, and rollback governance
- Audit events, evidence, and owner approval

### Out of scope

- Installing or configuring gateway software
- Creating a live service registry or service mesh
- Publishing DNS records or network routes
- Deploying services, containers, proxies, or workloads
- Issuing certificates, tokens, keys, or credentials
- Connecting GitHub, Telegram, WhatsApp, travel, billing, CRM, EPM, or payment services
- Processing personal, customer, employee, payment, or production data

## 3. Logical architecture

```text
Caller
  |
  v
Public / Private Entry Boundary
  |
  v
API Gateway
  |-- TLS and request normalization
  |-- Authentication and identity validation
  |-- Authorization and policy enforcement
  |-- Schema / size / content validation
  |-- Rate limit / quota / timeout
  |-- Route eligibility and version policy
  |
  +------> Governed Service Registry (metadata lookup)
  |
  +------> Approved Service Endpoint
                |
                +--> Service-level authorization
                +--> Business validation
                +--> Safe response contract
                +--> Audit metadata
  |
  v
Audit / Evidence Ledger
```

The registry must not be exposed as an unrestricted public directory. Registry queries return only the metadata needed by an authorized consumer. Sensitive endpoint details and operational metadata are restricted.

## 4. Gateway responsibility model

| Layer | Responsibility | Default |
|---|---|---|
| Transport | HTTPS and certificate validation | Required |
| Identity | Verify caller identity and token claims | Required |
| Authorization | Evaluate action, resource, scope, tenant | Deny |
| Request validation | Schema, type, size, content constraints | Reject invalid |
| Routing | Match approved service and API version | Allowlist |
| Abuse protection | Rate, quota, timeout, concurrency | Bounded |
| Resilience | Circuit breaker and safe retry policy | Fail closed |
| Response | Validate and redact response | Minimize |
| Audit | Record safe trace and decision metadata | Required |

The gateway must not replace service-level authorization. Each service independently enforces object-level access and business permissions.

## 5. Service identity and registry record

Every service registration must use a stable, unique service identity and an accountable owner.

Required registry fields:

| Field | Description |
|---|---|
| `service_id` | Immutable unique identifier |
| `service_name` | Human-readable service name |
| `owner_team` | Accountable owner |
| `lifecycle_state` | Proposed, approved, active, suspended, retired |
| `environment` | Design, test, staging, production |
| `api_contract_id` | Link to approved API contract |
| `api_versions` | Explicit supported versions |
| `data_classification` | Highest data class handled |
| `auth_profile` | Approved authentication profile ID |
| `allowed_consumers` | Explicit consumer/service identities |
| `health_policy_id` | Health and readiness policy |
| `dependency_refs` | Declared service dependencies |
| `evidence_refs` | Approval and verification references |
| `last_reviewed_at` | Review timestamp |
| `expiry_or_review_at` | Required revalidation date |

Do not place secret values, private keys, bearer tokens, customer data, or sensitive payload samples in the registry.

## 6. Registration lifecycle

```text
PROPOSED
   |
   v
SCHEMA_VALIDATED
   |
   v
SECURITY_REVIEW
   |
   v
OWNER_APPROVED
   |
   v
ELIGIBLE_FOR_DISCOVERY
   |
   v
ACTIVE (only after separate implementation authorization)
   |
   +--> SUSPENDED
   |
   +--> RETIRED
```

Rules:

1. Registration begins as PROPOSED and is not discoverable by ordinary consumers.
2. Required metadata and contract references must validate.
3. Security review checks identity, data class, consumers, dependencies, and health policy.
4. Owner approval is recorded against the exact registry revision.
5. Discovery eligibility is separate from route activation.
6. Activation requires a separate, explicit implementation and deployment authorization.
7. Suspended and retired services are removed from eligible route selection.
8. Registry changes are versioned and auditable; no silent overwrite.

## 7. Service discovery and route eligibility

A consumer may discover a service only when all conditions hold:

- Registry record exists and is schema-valid.
- Lifecycle state is OWNER_APPROVED or an explicitly authorized active state.
- Consumer identity is listed in the allowed-consumer policy.
- API contract version is supported and not deprecated.
- Service environment matches the caller's permitted environment.
- Data classification is within the consumer's authorization.
- Service is not suspended, retired, or under a security hold.
- Required health/readiness evidence is current.
- No unresolved critical security alert blocks the service.

Discovery metadata must be minimal. Discovery must never be treated as an authorization grant.

## 8. Route definition contract

Each route must be explicitly declared and linked to a service and contract.

Example (synthetic only):

```yaml
route:
  route_id: DRDK-ROUTE-SYNTHETIC-001
  public_path: /api/v1/example
  methods: [GET]
  service_id: DRDK-SVC-SYNTHETIC-001
  service_contract: DRDK-API-001
  contract_version: v1
  environment: design_only

  caller_policy:
    authentication_required: true
    allowed_scopes:
      - example.read
    allowed_consumers:
      - DRDK-CONSUMER-SYNTHETIC-001

  traffic_policy:
    rate_limit_profile: conservative
    timeout_ms: 3000
    retries: 0
    request_size_limit: explicitly_configured

  data_policy:
    classification: P1_INTERNAL
    secrets_in_payload: false

  governance:
    route_state: HOLD
    owner_approval_required: true
    runtime_enabled: false
```

A route may not use wildcard methods, wildcard consumers, unrestricted upstream hosts, or implicit production defaults. Mutation routes require a stricter review and idempotency policy.

## 9. Authentication and authorization enforcement

The gateway must validate issuer, audience, signature, expiry, and intended token use. It must not accept caller-supplied identity headers as proof of identity.

Authorization must evaluate:

- Authenticated principal
- Consumer/service identity
- Action and resource
- Tenant boundary, where applicable
- Scope and data classification
- Environment and service lifecycle state
- Owner approval or workflow approval for privileged actions

Rules:

1. Default deny.
2. Separate authentication from authorization.
3. Strip untrusted identity headers at ingress.
4. Do not allow caller-provided headers to override trusted identity context.
5. Re-check permission at request time.
6. Enforce authorization again inside the target service.
7. Never let gateway routing bypass owner-only approval, merge, or deployment controls.

## 10. Health, readiness, and dependency signals

Health signals must distinguish process liveness from ability to serve approved traffic.

| Signal | Meaning | Routing effect |
|---|---|---|
| Liveness | Process is alive | Does not prove service is usable |
| Readiness | Service can accept the approved request class | Required for route eligibility |
| Dependency health | Required dependencies meet policy | May degrade or block readiness |
| Security state | No active blocking security hold | Mandatory gate |
| Contract state | API contract remains supported | Mandatory gate |

Health endpoints must not disclose secrets, internal topology, stack traces, or sensitive dependency details. Public health responses should be minimal. Detailed diagnostics require restricted access.

A health check returning success is not proof of security, correctness, or business readiness.

## 11. Resilience and traffic controls

- Apply per-route and per-consumer rate limits and quotas.
- Bound request size, response size, concurrency, connection time, and total time.
- Use circuit breakers for unstable upstream dependencies.
- Retry only operations proven safe to retry; mutation routes require idempotency.
- Use bounded exponential backoff with jitter where retries are allowed.
- Avoid retry amplification across multiple gateway and service layers.
- Apply load shedding under resource pressure.
- Return safe 429, 502, 503, or 504 responses as appropriate.
- On unknown service identity, unhealthy readiness, or policy conflict, fail closed.
- Do not silently route to an unapproved fallback service.

## 12. Network and upstream security

- Use an explicit upstream destination allowlist.
- Require TLS and validate certificates and hostnames.
- Restrict service-to-service traffic to approved identities and destinations.
- Block loopback, link-local, private, reserved, and cloud metadata destinations for arbitrary user-controlled upstream targets.
- Revalidate DNS and every redirect target if redirects are explicitly permitted.
- Disable arbitrary URL forwarding and dynamic upstream selection from request parameters.
- Do not forward credentials across origins.
- Keep network policy separate from application authorization.
- Prefer private network paths for internal services, with identity-based authorization still required.

## 13. Versioning and deprecation

- Route definitions pin an explicit API contract major version.
- Breaking changes require a new major version and migration plan.
- Deprecation requires owner, affected-consumer inventory, notice period, and sunset date.
- Consumers must not silently fall back to a different contract version.
- Retired versions are removed from discovery eligibility after the approved sunset.
- Rollback restores a previously approved route/registry revision; it does not bypass current security policy.

## 14. Audit and change governance

Record the minimum necessary metadata for each registration, route, or policy change:

- Event ID and timestamp
- Actor and owner team
- Service ID and route ID
- Previous and new revision identifiers
- Change reason and approval reference
- Contract and policy versions
- Validation and security-review outcomes
- Evidence references
- Resulting lifecycle state

Do not log credentials, authorization headers, private keys, full payloads, or unnecessary personal data. Corrections are appended as new events. The audit trail must identify who changed what, when, why, and under which authority.

## 15. Failure handling

| Condition | Decision |
|---|---|
| Unknown service ID | BLOCKED |
| Duplicate service ID | FAIL |
| Missing owner | HOLD |
| Invalid registry schema | REJECT |
| Unapproved lifecycle state | BLOCKED |
| Consumer not allowlisted | BLOCKED |
| Contract version unsupported | REJECT / HOLD |
| Readiness signal stale | NOT TESTED / HOLD |
| Security hold active | BLOCKED |
| Upstream unavailable | 503 / HOLD |
| Registry unavailable | Fail closed for protected routes |
| Route points to unapproved host | BLOCKED |
| Evidence or approval mismatch | FAIL / HOLD |

No failure path may silently broaden permissions or route traffic to an unapproved service.

## 16. Security and verification gates

| Gate | Evidence required | Missing evidence |
|---|---|---|
| Service identity | Unique ID, owner, lifecycle record | HOLD |
| Registry integrity | Schema validation and revision history | NOT TESTED |
| Consumer access | Allowlist and scope matrix | BLOCKED |
| Route security | Explicit method/path/upstream policy | HOLD |
| TLS and identity | Certificate and identity validation evidence | NOT TESTED |
| Authorization | Positive and negative object-level tests | NOT TESTED |
| Health/readiness | Documented probes and failure behavior | NOT TESTED |
| Resilience | Rate, timeout, breaker, retry tests | NOT TESTED |
| Network egress | Destination allowlist and SSRF tests | NOT TESTED |
| Audit | Traceable change and approval records | NOT TESTED |
| Owner governance | Approval for exact revision | HOLD |

PASS is permitted only with dated, inspectable evidence for the exact revision. Synthetic examples and a completed document checklist do not count as live test evidence.

## 17. Operational separation

The following states must remain independent:

- **Registered:** metadata record exists.
- **Approved:** owner accepted the exact service definition.
- **Discoverable:** eligible authorized consumers may obtain minimal metadata.
- **Routable:** an approved gateway route exists.
- **Healthy:** current health evidence meets the declared policy.
- **Active:** a separately authorized runtime service is operating.

No one state implies another. In particular, registration or approval does not activate a route or service.

## 18. Rollout sequence (future, separately authorized)

1. Inventory existing public-facing and internal API candidates using authorized metadata only.
2. Define service owners, data classifications, and consumer identities.
3. Approve registry schema and lifecycle transitions.
4. Approve route templates and gateway policy profiles.
5. Validate authentication, authorization, network, and health requirements.
6. Test negative cases, failure isolation, and resilience in an isolated non-production environment.
7. Review evidence and exact revision with the owner.
8. Obtain separate authorization for implementation.
9. Obtain separate authorization for production deployment.
10. Monitor and periodically revalidate each active service.

This blueprint performs none of these rollout actions.

## 19. Synthetic registry example

```yaml
service_registry:
  registry_contract: DRDK-GW-001
  version: "1.0"
  status: HOLD
  mode: design_only

  service:
    service_id: DRDK-SVC-SYNTHETIC-001
    owner_team: SYNTHETIC_OWNER
    lifecycle_state: PROPOSED
    environment: design_only
    api_contract_id: DRDK-API-001
    supported_versions: [v1]
    data_classification: P1_INTERNAL

  discovery:
    enabled: false
    consumer_allowlist_required: true
    discovery_is_authorization: false

  gateway:
    route_activation: false
    default_policy: deny
    tls_required: true
    upstream_allowlist_required: true

  governance:
    owner_review_required: true
    runtime_enabled: false
    enrollment: not_enrolled
    execution_allowed: false
    deployment_allowed: false
    assistant_merge: false
```

## 20. Acceptance checklist

- [x] Gateway and registry responsibilities separated
- [x] Logical trust-boundary architecture defined
- [x] Service identity and registry schema defined
- [x] Registration lifecycle defined
- [x] Discovery eligibility rules defined
- [x] Route contract and least-privilege policy defined
- [x] Health and readiness signals distinguished
- [x] Resilience and network-egress controls defined
- [x] Versioning, audit, and failure handling defined
- [x] Operational states separated
- [ ] Independent architecture/security review
- [ ] Live service and route inventory
- [ ] Gateway/registry implementation tests
- [ ] Owner acceptance

## 21. Evidence and safety statement

- Documentation-only proposal; no gateway, registry, route, DNS, endpoint, certificate, credential, service mesh, or runtime was created or activated.
- No code was executed and no production or personal data was used.
- Live service discovery, gateway behavior, network policy, and health checks remain **NOT TESTED**.
- This document does not modify or supersede DRDK-FPI-002 or the T-25 API security contract.
- T-25 PR #385 was verified merged into `main` before this trigger began.
- Owner review and merge are required before this proposal becomes part of the default branch.

**T-26 outcome:** DRAFT COMPLETE; independent verification NOT TESTED; implementation HOLD.
