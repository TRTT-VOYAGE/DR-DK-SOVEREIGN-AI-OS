# T-66 — Application Scaffold Builder

## Purpose
Create a deterministic, in-memory application scaffold from a validated product specification and architecture input. The output is a file manifest with path/content pairs; it does not write to disk or modify a GitHub repository.

## Supported profiles
- `node-api`: Node.js 20 API skeleton with a minimal health response and Node test suite.
- `worker-api`: Fetch-handler skeleton with health response and tests.
- `static-web`: HTML/CSS/ES-module starter with tests.

## Contract
Import `buildApplicationScaffold` from `agent-bridge/application-scaffold-builder.mjs`. Inputs include a T-63-style specification (name, problem, semantic version, functional requirements), T-64-style architecture (components, security controls and deployment units), profile, npm package manager, license metadata and safe package slug.

## Output
Returns file paths and contents, file count, byte count and explicit scaffold-only status. No application business requirements are implemented beyond profile health/status plumbing.

## Safety and evidence boundary
- No filesystem writes, repository mutations, cloning, external template fetches or deployment.
- No third-party runtime dependencies are added.
- Product requirements and architecture are caller-supplied; this builder checks structure only.
- License metadata is copied as supplied and is not legal advice or a compliance conclusion.
- Security approval and deployment authorization remain false.

## Test
`node --test tests/test_application_scaffold_builder.mjs`


## Generated text integrity
Generated `.gitignore`, architecture documentation and static-web source files use actual newline delimiters. The focused test suite asserts that generated text does not contain literal `\\n` escape sequences in place of line breaks.
