# T-63 — Product Specification Builder

## Purpose
Build a structured, traceable draft product specification from explicitly supplied product decisions. The builder does not invent requirements, perform market research, choose architecture, estimate delivery, certify security or authorize launch.

## Contract
Import `buildProductSpecification` from `agent-bridge/product-specification-builder.mjs`.

Required inputs include product definition, target users, platforms, MVP goals, in/out-of-scope boundaries, user stories with acceptance criteria, functional and non-functional requirements, and success metrics. Optional lists capture constraints, assumptions, dependencies, risks and open questions.

IDs for user stories, functional requirements, non-functional requirements and risks must be unique within their respective collection. Requirement priorities are `MUST`, `SHOULD` or `COULD`. Risk likelihood and impact are `LOW`, `MEDIUM` or `HIGH`.

## Output
Returns a structured specification and Markdown draft, completeness indicator, unresolved question/assumption/risk counts and explicit review status. A successful build means only that supplied data passed structural validation. It does not mean the product is approved or complete.

## Safety and evidence boundary
- Only caller-supplied inputs are used; no web, model, repository, credential or external service calls.
- Missing requirements are not inferred or silently filled in.
- An empty risk list is labelled as no risks supplied, not proof of no risks.
- `requirementsInvented`, `launchAuthorized` and `deploymentAuthorized` remain `false`.
- Owner and engineering review are required before implementation planning.

## Test
`node --test tests/test_product_specification_builder.mjs`
