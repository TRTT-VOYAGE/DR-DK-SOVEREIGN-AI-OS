import test from "node:test";
import assert from "node:assert/strict";
import { selectStarterTemplates } from "../../engine/agent-bridge/starter-template-selector.mjs";

const project = {
  requiredCapabilities: ["authentication", "database", "audit-log"],
  preferredCapabilities: ["offline-mode"],
  runtime: "Node.js 20",
  deploymentTarget: "Cloudflare Workers",
  dataSensitivity: "confidential",
  needsDatabase: true,
  needsAuthentication: true,
  commercialUse: true,
  canProvideAttribution: true,
  acceptedLicenseIds: ["MIT", "Apache-2.0"]
};
const template = {
  id: "TPL_A",
  name: "Verified Worker Starter",
  summary: "A starter kit for authenticated APIs with persistent data and automated checks.",
  capabilities: ["authentication", "database", "audit-log", "offline-mode"],
  runtimes: ["Node.js 20"],
  deploymentTargets: ["Cloudflare Workers"],
  dataSensitivitySupport: ["internal", "confidential"],
  includesDatabase: true,
  includesAuthentication: true,
  licenseId: "MIT",
  commercialUseAllowed: true,
  modificationAllowed: true,
  attributionRequired: false,
  provenance: "caller_verified",
  sourceUrl: "https://example.com/worker-starter",
  testEvidence: "PASS",
  securityReview: "PASS",
  maintenanceStatus: "active",
  version: "1.2.0"
};

test("ranks eligible templates using explicit project constraints", () => {
  const result = selectStarterTemplates({ project, templates: [template] });
  assert.equal(result.status, "PASS");
  assert.equal(result.eligibleCount, 1);
  assert.equal(result.rankedTemplates[0].id, "TPL_A");
  assert.equal(result.rankedTemplates[0].eligible, true);
  assert.equal(result.rankedTemplates[0].score, 100);
  assert.equal(result.selectionAuthorized, false);
  assert.equal(result.licenseVerified, false);
  assert.match(result.markdown, /Eligible candidates found/);
});

test("blocks templates that fail license, provenance, test or security hard gates", () => {
  const candidate = { ...template, licenseId: "GPL-3.0-only", provenance: "unverified", testEvidence: "NOT_TESTED", securityReview: "FAIL" };
  const result = selectStarterTemplates({ project, templates: [candidate] });
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.eligibleCount, 0);
  assert.ok(result.rankedTemplates[0].reasons.some(x => x.includes("accepted-license")));
  assert.ok(result.rankedTemplates[0].reasons.some(x => x.includes("provenance")));
  assert.ok(result.rankedTemplates[0].reasons.some(x => x.includes("test evidence")));
  assert.ok(result.rankedTemplates[0].reasons.some(x => x.includes("Security review")));
});

test("blocks unsupported capabilities, runtime, deployment and data sensitivity", () => {
  const candidate = { ...template, capabilities: [], runtimes: ["Python"], deploymentTargets: ["Kubernetes"], dataSensitivitySupport: ["public"] };
  const result = selectStarterTemplates({ project, templates: [candidate] });
  assert.equal(result.status, "BLOCKED");
  assert.ok(result.rankedTemplates[0].missingRequired.length > 0);
  assert.equal(result.rankedTemplates[0].runtimeScore, 0);
  assert.equal(result.rankedTemplates[0].deployScore, 0);
  assert.equal(result.rankedTemplates[0].sensitivityScore, 0);
});

test("requires explicit license permissions and attribution compatibility", () => {
  const candidate = { ...template, commercialUseAllowed: false, modificationAllowed: false, attributionRequired: true };
  const restrictedProject = { ...project, canProvideAttribution: false };
  const result = selectStarterTemplates({ project: restrictedProject, templates: [candidate] });
  assert.equal(result.status, "BLOCKED");
  assert.ok(result.rankedTemplates[0].reasons.some(x => x.includes("Commercial use")));
  assert.ok(result.rankedTemplates[0].reasons.some(x => x.includes("Modification")));
  assert.ok(result.rankedTemplates[0].reasons.some(x => x.includes("attribution")));
});

test("rejects malformed catalog entries, duplicate IDs and invalid enums", () => {
  assert.equal(selectStarterTemplates({ project, templates: [] }).status, "NOT TESTED");
  assert.equal(selectStarterTemplates({ project, templates: [template, template] }).status, "NOT TESTED");
  assert.equal(selectStarterTemplates({ project, templates: [{ ...template, sourceUrl: "http://example.com" }] }).status, "NOT TESTED");
  assert.equal(selectStarterTemplates({ project, templates: [{ ...template, provenance: "verified" }] }).status, "NOT TESTED");
  assert.equal(selectStarterTemplates({ project: { ...project, dataSensitivity: "secret" }, templates: [template] }).status, "NOT TESTED");
});

test("sorts eligible templates before blocked candidates and uses stable ID tie-breaks", () => {
  const low = { ...template, id: "TPL_Z", capabilities: ["authentication"], securityReview: "NOT_TESTED" };
  const equal = { ...template, id: "TPL_B" };
  const first = { ...template, id: "TPL_A" };
  const result = selectStarterTemplates({ project, templates: [low, equal, first] });
  assert.deepEqual(result.rankedTemplates.map(x => x.id), ["TPL_A", "TPL_B", "TPL_Z"]);
  assert.equal(result.rankedTemplates[2].eligible, false);
});

test("keeps the selection non-authoritative and labels source metadata unverified", () => {
  const result = selectStarterTemplates({ project, templates: [template] });
  assert.equal(result.licenseVerified, false);
  assert.equal(result.selectionAuthorized, false);
  assert.match(result.markdown, /not independently verified/);
  assert.match(result.markdown, /not an adoption decision/);
});
