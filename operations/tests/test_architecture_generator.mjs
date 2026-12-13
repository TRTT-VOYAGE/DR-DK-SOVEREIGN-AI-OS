import test from "node:test";
import assert from "node:assert/strict";
import { generateArchitecture } from "../../engine/agent-bridge/architecture-generator.mjs";

const valid = {
  systemName: "TRTT Sample Workspace",
  purpose: "Provide a collaborative workspace for small teams with controlled access to project information.",
  context: "The first release is a web application with a managed API and a relational persistence service.",
  preparedDate: "2026-12-06",
  version: "0.1.0",
  architectureStyle: "modular-monolith",
  users: ["Workspace administrators", "Team members"],
  components: [
    { id: "WEB", name: "Web Client", responsibility: "Render workspace screens and submit authenticated user actions.", kind: "frontend", trustZone: "public", deploymentTarget: "Static web hosting" },
    { id: "API", name: "Application API", responsibility: "Validate requests and coordinate workspace business operations.", kind: "api", trustZone: "application", deploymentTarget: "Managed application runtime" },
    { id: "DB", name: "Workspace Database", responsibility: "Persist workspace records and membership information.", kind: "database", trustZone: "private", deploymentTarget: "Managed relational database" }
  ],
  connections: [
    { id: "C1", from: "WEB", to: "API", protocol: "HTTPS JSON", dataDescription: "Authenticated workspace commands and responses", authentication: "Session token validated by the API", encryption: "TLS in transit", failureBehavior: "Return a bounded error and preserve retry context", mode: "sync" },
    { id: "C2", from: "API", to: "DB", protocol: "Database driver", dataDescription: "Workspace records and membership queries", authentication: "Scoped application database identity", encryption: "TLS in transit", failureBehavior: "Abort transaction and emit a redacted error event", mode: "sync" }
  ],
  dataStores: [
    { id: "STORE1", name: "Workspace Records", ownerComponentId: "DB", classification: "confidential", dataTypes: ["Workspace metadata", "Membership records"], retention: "Owner-defined retention policy", encryptionAtRest: "Managed database encryption", backupStrategy: "Daily encrypted backups with restore testing", residency: "Owner-selected deployment region" }
  ],
  securityControls: [
    { id: "SEC1", control: "Enforce least-privilege authorization for every workspace operation.", appliesTo: ["API", "DB"], verification: "Automated authorization tests cover role and tenant boundaries." }
  ],
  deploymentUnits: [
    { id: "DEP1", name: "Workspace application stack", componentIds: ["WEB", "API", "DB"], environment: "Separate staging and production environments", scaling: "Scale API instances based on measured request load", secretsManagement: "Use managed secret storage; never place secrets in source control", rollback: "Revert to the last verified application artifact and compatible schema." }
  ],
  qualityAttributes: [
    { id: "QA1", attribute: "Availability", target: "Define a service availability objective before public launch.", verification: "Measure uptime from independent health probes." }
  ],
  decisions: [
    { id: "ADR1", title: "Initial application topology", decision: "Use a modular monolith for the first release.", rationale: "The first release has a bounded domain and one team operating it.", alternatives: ["Microservices", "Serverless functions"] }
  ],
  assumptions: ["The initial release has one primary deployment region."],
  risks: ["Tenant isolation defects could expose workspace data."],
  openQuestions: ["What recovery point and recovery time objectives are required?"]
};

test("generates a structured architecture draft, Mermaid diagram and review boundaries", () => {
  const result = generateArchitecture(valid);
  assert.equal(result.status, "PASS");
  assert.equal(result.architectureStatus, "DRAFT_REQUIRES_OWNER_ENGINEERING_AND_SECURITY_REVIEW");
  assert.equal(result.componentCount, 3);
  assert.equal(result.connectionCount, 2);
  assert.equal(result.dataStoreCount, 1);
  assert.match(result.mermaid, /flowchart LR/);
  assert.match(result.mermaid, /WEB -->/);
  assert.match(result.markdown, /## 6\. Security controls/);
  assert.match(result.markdown, /## 7\. Deployment topology/);
  assert.equal(result.architectureInvented, false);
  assert.equal(result.securityApproved, false);
  assert.equal(result.deploymentAuthorized, false);
});

test("rejects malformed top-level data, style, date and version", () => {
  assert.equal(generateArchitecture(null).status, "NOT TESTED");
  assert.equal(generateArchitecture({ ...valid, architectureStyle: "magic" }).status, "NOT TESTED");
  assert.equal(generateArchitecture({ ...valid, preparedDate: "2026-02-31" }).status, "NOT TESTED");
  assert.equal(generateArchitecture({ ...valid, version: "vNext" }).status, "NOT TESTED");
});

test("rejects duplicate IDs across collections and malformed component IDs", () => {
  const duplicate = structuredClone(valid);
  duplicate.connections[0].id = "WEB";
  assert.equal(generateArchitecture(duplicate).status, "NOT TESTED");
  const malformed = structuredClone(valid);
  malformed.components[0].id = "web;DROP";
  assert.equal(generateArchitecture(malformed).status, "NOT TESTED");
});

test("rejects connections, data stores, controls and deployments with unknown component references", () => {
  const connection = structuredClone(valid);
  connection.connections[0].to = "UNKNOWN";
  assert.equal(generateArchitecture(connection).status, "NOT TESTED");
  const store = structuredClone(valid);
  store.dataStores[0].ownerComponentId = "UNKNOWN";
  assert.equal(generateArchitecture(store).status, "NOT TESTED");
  const security = structuredClone(valid);
  security.securityControls[0].appliesTo = ["UNKNOWN"];
  assert.equal(generateArchitecture(security).status, "NOT TESTED");
  const deployment = structuredClone(valid);
  deployment.deploymentUnits[0].componentIds = ["WEB", "UNKNOWN"];
  assert.equal(generateArchitecture(deployment).status, "NOT TESTED");
});

test("rejects invalid classifications, sync modes, missing security and deployment controls", () => {
  const classification = structuredClone(valid);
  classification.dataStores[0].classification = "secret";
  assert.equal(generateArchitecture(classification).status, "NOT TESTED");
  const mode = structuredClone(valid);
  mode.connections[0].mode = "stream";
  assert.equal(generateArchitecture(mode).status, "NOT TESTED");
  assert.equal(generateArchitecture({ ...valid, securityControls: [] }).status, "NOT TESTED");
  assert.equal(generateArchitecture({ ...valid, deploymentUnits: [] }).status, "NOT TESTED");
});

test("escapes diagram labels and Markdown while retaining explicit caller values", () => {
  const candidate = structuredClone(valid);
  candidate.components[0].name = "Web Client [Public] \"Node\"";
  const result = generateArchitecture(candidate);
  assert.equal(result.status, "PASS");
  assert.doesNotMatch(result.mermaid, /\[Public\]/);
  assert.doesNotMatch(result.mermaid, /\"Node\"/);
  assert.match(result.markdown, /Web Client \\\[Public\\\]/);
});

test("empty optional collections are not represented as evidence of no risks or no open questions", () => {
  const candidate = structuredClone(valid);
  candidate.dataStores = [];
  candidate.connections = [];
  candidate.decisions = [];
  candidate.assumptions = [];
  candidate.risks = [];
  candidate.openQuestions = [];
  const result = generateArchitecture(candidate);
  assert.equal(result.status, "PASS");
  assert.match(result.markdown, /No risks supplied\. This is not evidence that no risks exist\./);
  assert.match(result.markdown, /No open questions supplied\. Review completeness before implementation\./);
  assert.equal(result.architecture.dataStores.length, 0);
  assert.equal(result.architectureInvented, false);
});

test("requires explicit authentication, encryption, failure behavior and deployment rollback", () => {
  const missing = structuredClone(valid);
  missing.connections[0].authentication = "";
  assert.equal(generateArchitecture(missing).status, "NOT TESTED");
  const rollback = structuredClone(valid);
  rollback.deploymentUnits[0].rollback = "no";
  assert.equal(generateArchitecture(rollback).status, "NOT TESTED");
});
