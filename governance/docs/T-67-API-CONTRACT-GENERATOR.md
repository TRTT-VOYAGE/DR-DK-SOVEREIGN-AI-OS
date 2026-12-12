# T-67 — API Contract Generator

## Purpose
Generate an OpenAPI 3.1 contract and readable Markdown reference from explicit endpoint definitions supplied by the caller.

## Contract
Import generateApiContract from agent-bridge/api-contract-generator.mjs.

Inputs include API name/version/description, HTTPS or localhost servers, and endpoint operations with unique IDs and operation IDs, paths, methods, tags, auth declarations, parameters, request body schemas and response definitions.

Supported methods are GET, POST, PUT, PATCH and DELETE. Supported auth modes are none, HTTP bearer and API key. Schemas support primitive fields and flat objects.

## Validation
- Path placeholders must have matching required path parameters.
- Endpoint IDs, operation IDs and method/path pairs must be unique.
- Each operation must define at least one 2xx response.
- Schemas, response codes, methods, auth modes and server URLs are validated.
- Server URLs are parsed as absolute URLs; remote URLs require HTTPS and embedded credentials/fragments are rejected.
- Request and response content types must use media-type syntax; duplicate parameter name/location pairs and malformed path placeholders are rejected.
- API-key security scheme names derive from unique endpoint IDs to prevent sanitized-name collisions.
- Remote server URLs must use HTTPS; HTTP is accepted only for localhost.

## Safety and evidence boundary
- Uses caller-supplied API metadata only; no endpoint is contacted.
- Does not generate a server implementation, SDK, credentials, tests against a live service, deployment or publication.
- OpenAPI output is not proof of implementation conformance or security.
- Review authorization, error semantics, data classification, compatibility and threat scenarios before use.

## Test
node --test tests/test_api_contract_generator.mjs
node --check agent-bridge/api-contract-generator.mjs
