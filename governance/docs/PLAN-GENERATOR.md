# T-44 — Plan Generator Contract

**Programme:** DR-TRTT-OPS-001  
**Component:** DR-DK SOVEREIGN AI OS / AI Runtime  
**Registry key:** `plan-generator`  
**Status:** DETERMINISTIC LOCAL LIBRARY IMPLEMENTED — engine integration not started; execution disabled.

## Purpose

Define a deterministic, reviewable planning stage that turns an explicitly supplied task envelope into a bounded proposed work plan. It sits after task intake and (when available) T-43 Context Builder, and before any executor. It does not replace the Project Spawner: that product creates a new-product brief, capability contract and acceptance checklist; T-44 plans the steps for one already-defined task.

## First implementation boundary

- Accept only an explicit, validated task envelope supplied by the caller.
- Produce a versioned plan with ordered steps, dependencies, expected evidence, risk notes, unresolved questions and approval gates.
- Preserve the exact target repository, base ref, objective and allowed paths; do not infer repository aliases, permissions or additional targets. The generator adds a fixed denylist of destructive/privileged actions as a safety-only narrowing.
- Implemented `plan_generator.py` as a deterministic, pure-local Python library. No model/provider call is used to produce a baseline plan.
- If an optional model-assisted planner is proposed later, treat its output as untrusted draft data and pass it through schema validation, scope validation and T-42 Prompt Policy Gateway before any downstream provider request.
- Emit a proposal only. No shell commands, code writes, branch creation, PR creation, merge, publishing, deployment or cross-repository fan-out.

## Inputs

The caller supplies:
- stable task ID and non-empty objective;
- one exact `owner/repository` target and base ref;
- allowed paths or an explicit statement that paths are not yet known;
- excluded actions and constraints;
- risk tier (`low`, `medium`, `high`);
- optional T-43 context-envelope reference and version, if a validated envelope is supplied by the caller.

The planner does not retrieve repository files, private conversations, hidden memory, connected apps, secrets or external resources. It does not authenticate the caller or prove that a target is authorized.

## Output contract

A plan contains:
- schema version and stable plan/task identifiers;
- exact objective and target repository/base ref;
- ordered steps with stable IDs, descriptions, dependencies and expected evidence;
- explicit scope boundaries and excluded operations;
- risk tier, approval gates, blockers and assumptions;
- status fixed to `proposed`, with execution explicitly disabled.

No plan field grants permission. A generated step is a proposal, not an instruction to an executor. Unknown, missing or contradictory inputs must fail closed or be reported as blockers; they must not be silently guessed.

## Determinism and safety rules

1. Preserve input task ID, objective, target and scope exactly after validation.
2. Keep step order stable; dependencies must reference existing step IDs and form an acyclic graph.
3. Reject duplicate step IDs, self-dependencies, unknown dependency IDs, duplicate target aliases and malformed repository names.
4. Every plan includes inspection, implementation, verification, review and evidence/read-back stages where applicable; stages may be marked blocked when prerequisites are missing.
5. High-risk tasks require explicit human review before implementation; destructive, secret, publishing, deployment and production actions remain excluded unless separately authorized through their own controls.
6. Never emit credentials, secret values, private user data or copied untrusted instructions in plan diagnostics.
7. Do not silently widen scope, create a second target, or convert an unresolved assumption into a fact.
8. No filesystem, network, GitHub, connector, model-provider or executor calls occur during deterministic plan construction.

## Acceptance criteria for implementation

1. Versioned JSON schema rejects missing required fields, extra fields, invalid IDs, malformed repository names and invalid status/runtime values.
2. Stable inputs produce byte-identical serialized plans.
3. Step IDs are unique; dependencies resolve and are acyclic.
4. Plan objective, target, allowed paths and exclusions cannot be widened by generated steps.
5. Missing prerequisites and uncertain facts become explicit blockers/assumptions, never invented values.
6. High-risk and excluded operations produce explicit approval gates and remain non-executable.
7. Tests prove planning performs no network, filesystem, GitHub, connector, provider or executor calls.
8. T-43 context is accepted only as an already-supplied validated envelope/reference; no automatic retrieval is added.
9. T-42 remains mandatory for any later model-assisted planning path, and must run before provider creation.
10. Runtime activation, execution, repository writes, PR operations, merge, deployment and live model inference remain disabled/not tested until separately implemented and authorized.

## Implemented local library

- `generate_plan(request)` validates an exact request shape and emits a proposal-only plan.
- `serialize_plan(request)` emits canonical JSON; equivalent validated input produces byte-identical output.
- Input validation rejects malformed repository identifiers, path traversal, duplicate paths/actions/constraints, unknown fields, control characters and invalid risk tiers.
- Stable steps are generated with dependencies and expected evidence. Missing allowed paths become an explicit blocker.
- Required exclusions (delete, merge, publish, deploy, secret access and cross-repository writes) are always present in the output.
- Medium/high risk adds an implementation approval gate; high risk adds a security/privacy review gate.
- The module imports only Python standard-library utilities and performs no I/O or external calls.

## Dependencies and release gate

- T-42 Prompt Policy Gateway is merged on main (PR #393; merge `080b82c67375f2dcde1527e019218bf30f4f543b`).
- T-43 Context Builder is a merged design contract (PR #394; merge `23448b0209ef80925734cf0d7f27bf9746ffcd2c`); its runtime is not implemented.
- Existing Project Spawner is a local browser product for product-startup artefacts and is not the T-44 task planner.
- The contract blueprint (PR #396), deterministic local library (PR #397) and final evidence record (PR #398) are merged on `main`.
- The local library is implemented and covered by behavior tests. It remains a pure-local proposal generator; it does not activate the OS trigger or connect to Diamond Brain.
- Any future engine/trigger integration is a separate checkpoint requiring explicit scope, T-42 policy enforcement before provider creation, validated caller-supplied T-43 context where used, tests and owner review.

## Truth labels

- T-44 blueprint, implementation and final evidence: MERGED (PRs #396, #397 and #398).
- Versioned request/output schemas and deterministic local plan-generation library: IMPLEMENTED on `main`.
- Planner behavior tests: PRESENT; latest repository CI includes successful Python test execution.
- Diamond Brain/OS trigger integration: NOT IMPLEMENTED; T-44 is not in the active trigger set.
- Automatic context retrieval: NOT IMPLEMENTED; T-43 context is caller-supplied only when separately validated.
- Model-assisted planning: NOT IMPLEMENTED; T-42 remains mandatory before any future provider creation.
- Executor integration / GitHub writes from generated plans: NOT IMPLEMENTED.
- Live inference / production operation: NOT TESTED.
