# T-45 — Plan Validator Contract

**Programme:** DR-TRTT-OPS-001  
**Component:** DR-DK SOVEREIGN AI OS / AI Runtime  
**Registry key:** `plan-validator`  
**Status:** Deterministic local validator library; no executor or trigger integration.

## Purpose

Validate a T-44 proposed plan envelope before it can be considered for later review. T-45 checks structure and safety invariants; it does not authorize a task, prove repository permissions, inspect a repository, execute steps, or turn a proposal into an approved plan.

## Input and output

- Input: an explicitly supplied plan envelope, optionally paired with the original T-44 request to bind task ID, objective, exact target, allowed paths, constraints and risk tier.
- Output: a versioned validation report with a boolean validity result, stable reason codes, empty warnings list, optional plan ID and `execution_permitted=false`.
- Invalid input is rejected with reason codes only. The validator does not echo rejected content into diagnostics.

## Required invariants

1. Exact top-level, target, scope and step object shapes; unknown fields fail closed.
2. Version `1.0`, a well-formed plan ID, task ID, repository identifier, base ref and risk tier.
3. Unique, safe relative allowed paths and unique, non-empty excluded-action list.
4. Mandatory exclusions always include delete, merge, publish, deploy, secret access and cross-repository writes.
5. One to fifty steps; stable unique step IDs; valid titles/descriptions and non-empty evidence requirements.
6. Every dependency references a known step, is not self-referential, points to an earlier step, and the graph is acyclic.
7. Medium/high risk requires an implementation approval gate; high risk also requires a security/privacy review gate.
8. Status remains `proposed`; `execution_enabled` must be the boolean false.
9. When the original request is supplied, task ID, objective, exact target and risk tier must match; allowed paths and constraints must be unchanged; requested exclusions may only be strengthened, never removed.
10. A successful validation report still sets `execution_permitted=false`. Validation is not authorization.

## Implementation boundary

`plan_validator.py` is a deterministic standard-library-only module. `validate_plan(plan, expected_request=None)` performs in-memory checks and returns stable reason codes. It does not import T-44 to avoid hidden regeneration or trust assumptions; tests explicitly validate actual T-44 output.

No filesystem, network, GitHub, connector, model-provider, context retrieval or executor calls occur. No trigger activation, Diamond Brain integration, repository writes, PR operations, merge, deployment or live inference are performed by the validator.

## Test coverage

Automated tests cover valid T-44 output, malformed shapes, execution/status escalation, missing mandatory exclusions, target/scope widening, unknown/self/out-of-order dependencies, duplicate IDs, cycles, risk approval gates, unsafe paths and non-echoing diagnostics.

## Future integration gates

- Any model-assisted plan generation must pass the T-42 Prompt Policy Gateway before provider creation.
- Any supplied context must already be validated by T-43; no retrieval is introduced here.
- Any future consumer must independently enforce authorization and approval. A valid T-45 report is never a permission token.
- Trigger/engine integration and any execution capability require separate implementation, security review and explicit release evidence.
