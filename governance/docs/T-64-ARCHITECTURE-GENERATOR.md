# T-64 — Architecture Generator

## Purpose
Generate a structured architecture draft, component interaction diagram and reviewable Markdown design from explicitly supplied architecture decisions.

## Contract
Import `generateArchitecture` from `agent-bridge/architecture-generator.mjs`.

Required inputs:
- System name, purpose, context, prepared date, version and architecture style.
- Intended users.
- Components with unique IDs, responsibility, kind, trust zone and deployment target.
- Security controls, deployment units and measurable quality attributes.
- Connections (when present) with endpoints, protocol, data description, authentication, encryption, sync mode and failure behavior.
- Data stores (when present) with owner, classification, data types, retention, at-rest protection, backup and residency.
- Architecture decisions, assumptions, risks and open questions may be supplied explicitly.

References from connections, stores, controls and deployment units must resolve to declared component IDs. Record IDs must be unique across all architecture collections.

## Output
Returns a structured architecture object, Markdown design, Mermaid flowchart, structural completeness indicator and record counts. `PASS` means the supplied architecture passed structural validation only; it is not an architecture quality score.

## Safety and evidence boundary
- Uses caller-supplied inputs only; no external research, AI inference, repository reads, credentials, or service calls.
- Does not invent missing components, interfaces, controls, deployment choices or requirements.
- Requires explicit security controls, deployment topology and quality attributes.
- Security approval and deployment authorization always remain false.
- The output is not a threat model, security certification, compliance opinion, cost/capacity estimate or production deployment plan.
- Owner, engineering and security review are required before implementation.

## Test
`node --test tests/test_architecture_generator.mjs`
