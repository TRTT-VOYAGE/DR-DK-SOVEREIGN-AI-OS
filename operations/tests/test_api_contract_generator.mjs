import test from "node:test";
import assert from "node:assert/strict";
import { generateApiContract } from "../../engine/agent-bridge/api-contract-generator.mjs";

const valid = {
  apiName: "Workspace API",
  version: "1.0.0",
  description: "API contract for workspace and membership operations.",
  servers: [{ url: "https://api.example.test/v1", description: "Documented production base URL; not contacted" }],
  endpoints: [
    {
      id: "EP1", path: "/workspaces/{workspaceId}", method: "get",
      summary: "Read a workspace", description: "Returns a workspace summary for an authorized member.",
      operationId: "getWorkspace", tags: ["workspaces"],
      auth: { type: "bearer" },
      parameters: [{ name: "workspaceId", in: "path", required: true, schema: { type: "string" } }],
      responses: [
        { status: "200", description: "Workspace returned", contentType: "application/json", schema: { type: "object", properties: { id: { type: "string" }, name: { type: "string" } }, required: ["id", "name"] } },
        { status: "404", description: "Workspace not found" }
      ]
    },
    {
      id: "EP2", path: "/workspaces", method: "post",
      summary: "Create a workspace", description: "Creates a workspace using the submitted name.",
      operationId: "createWorkspace", tags: ["workspaces"],
      auth: { type: "apiKey", in: "header", name: "X-Request-Key" },
      parameters: [],
      requestBody: { required: true, contentType: "application/json", schema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] } },
      responses: [{ status: "201", description: "Workspace created" }]
    }
  ]
};

test("generates OpenAPI 3.1 operations, auth and schemas", () => {
  const result = generateApiContract(valid);
  assert.equal(result.status, "PASS");
  assert.equal(result.openapi.openapi, "3.1.0");
  assert.equal(result.endpointCount, 2);
  assert.equal(result.openapi.paths["/workspaces/{workspaceId}"].get.security[0].bearerAuth.length, 0);
  assert.equal(result.openapi.paths["/workspaces"].post.requestBody.required, true);
  assert.ok(result.openapi.components.securitySchemes.bearerAuth);
  assert.match(result.markdown, /GET \/workspaces/);
  assert.equal(result.apiVerified, false);
  assert.equal(result.serverContacted, false);
});

test("rejects malformed server URLs, operation IDs and methods", () => {
  assert.equal(generateApiContract({ ...valid, servers: [{ url: "http://example.test", description: "Unencrypted remote server" }] }).status, "NOT TESTED");
  const op = structuredClone(valid); op.endpoints[0].operationId = "bad-id";
  assert.equal(generateApiContract(op).status, "NOT TESTED");
  const method = structuredClone(valid); method.endpoints[0].method = "TRACE";
  assert.equal(generateApiContract(method).status, "NOT TESTED");
});

test("rejects path placeholders without required matching parameters", () => {
  const missing = structuredClone(valid); missing.endpoints[0].parameters = [];
  assert.equal(generateApiContract(missing).status, "NOT TESTED");
  const optional = structuredClone(valid); optional.endpoints[0].parameters[0].required = false;
  assert.equal(generateApiContract(optional).status, "NOT TESTED");
});

test("rejects duplicate endpoint IDs, operation IDs and method/path pairs", () => {
  const ids = structuredClone(valid); ids.endpoints[1].id = "EP1";
  assert.equal(generateApiContract(ids).status, "NOT TESTED");
  const operations = structuredClone(valid); operations.endpoints[1].operationId = "getWorkspace";
  assert.equal(generateApiContract(operations).status, "NOT TESTED");
  const pair = structuredClone(valid); pair.endpoints[1].path = "/workspaces/{workspaceId}"; pair.endpoints[1].method = "GET"; pair.endpoints[1].operationId = "getWorkspaceAgain";
  assert.equal(generateApiContract(pair).status, "NOT TESTED");
});

test("requires a 2xx response and valid schemas", () => {
  const noSuccess = structuredClone(valid); noSuccess.endpoints[0].responses = [{ status: "404", description: "Not found" }];
  assert.equal(generateApiContract(noSuccess).status, "NOT TESTED");
  const badSchema = structuredClone(valid); badSchema.endpoints[0].responses[0].schema.properties.id.type = "binary";
  assert.equal(generateApiContract(badSchema).status, "NOT TESTED");
});

test("supports explicitly unauthenticated operations", () => {
  const open = structuredClone(valid); open.endpoints[0].auth = { type: "none" };
  const result = generateApiContract(open);
  assert.equal(result.status, "PASS");
  assert.deepEqual(result.openapi.paths["/workspaces/{workspaceId}"].get.security, []);
});

test("does not claim the contract or API implementation was independently verified", () => {
  const result = generateApiContract(valid);
  assert.equal(result.contractInvented, false);
  assert.equal(result.apiVerified, false);
  assert.equal(result.serverContacted, false);
  assert.equal(result.deploymentAuthorized, false);
  assert.match(result.markdown, /does not prove that a server implements/);
});

test("rejects malformed, credentialed and non-local insecure server URLs", () => {
  for (const url of ["https://", "https://user:pass@api.example.test/v1", "https://api.example.test/v1#fragment", "http://example.test"]) {
    assert.equal(generateApiContract({ ...valid, servers: [{ url, description: "Invalid server URL fixture" }] }).status, "NOT TESTED");
  }
  assert.equal(generateApiContract({ ...valid, servers: [{ url: "http://localhost:3000/v1", description: "Local development server" }] }).status, "PASS");
});

test("rejects duplicate parameters and invalid request or response media types", () => {
  const duplicate = structuredClone(valid);
  duplicate.endpoints[0].parameters.push({ name: "workspaceId", in: "path", required: true, schema: { type: "string" } });
  assert.equal(generateApiContract(duplicate).status, "NOT TESTED");
  const badRequestType = structuredClone(valid);
  badRequestType.endpoints[1].requestBody.contentType = "not-a-media-type";
  assert.equal(generateApiContract(badRequestType).status, "NOT TESTED");
  const badResponseType = structuredClone(valid);
  badResponseType.endpoints[0].responses[0].contentType = "application json";
  assert.equal(generateApiContract(badResponseType).status, "NOT TESTED");
});

test("rejects malformed path placeholders and avoids API-key scheme-name collisions", () => {
  const malformed = structuredClone(valid);
  malformed.endpoints[0].path = "/workspaces/{workspaceId";
  assert.equal(generateApiContract(malformed).status, "NOT TESTED");
  const collision = structuredClone(valid);
  collision.endpoints.push({
    id: "EP3", path: "/members", method: "get",
    summary: "List members", description: "Returns a list of members in the workspace.",
    operationId: "listMembers", tags: ["members"],
    auth: { type: "apiKey", in: "header", name: "XRequestKey" },
    parameters: [],
    responses: [{ status: "200", description: "Members returned" }]
  });
  const result = generateApiContract(collision);
  assert.equal(result.status, "PASS");
  assert.ok(result.openapi.components.securitySchemes.apiKey_EP2);
  assert.ok(result.openapi.components.securitySchemes.apiKey_EP3);
});
