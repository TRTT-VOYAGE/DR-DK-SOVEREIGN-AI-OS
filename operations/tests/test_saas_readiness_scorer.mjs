import test from "node:test";
import assert from "node:assert/strict";
import { scoreSaasReadiness } from "../../engine/agent-bridge/saas-readiness-scorer.mjs";

const evidence = [
  { id: "req-1", kind: "requirements_review", provenance: "human_review", finding: "Product requirements and intended user workflows were reviewed.", observedAt: "2026-12-01", artifactRef: "docs/product-requirements.md" },
  { id: "feature-1", kind: "feature_test", provenance: "repository_artifact", finding: "The primary user workflow has a reproducible acceptance test.", observedAt: "2026-12-02", artifactRef: "tests/acceptance.test.mjs" },
  { id: "ci-1", kind: "automated_test_run", provenance: "automated_ci", finding: "The required automated test suite completed successfully.", observedAt: "2026-12-03", artifactRef: "https://github.com/example/app/actions/runs/123" },
  { id: "security-1", kind: "security_review", provenance: "human_review", finding: "A documented security review recorded no unresolved critical findings.", observedAt: "2026-12-03", artifactRef: "reviews/security-review.md" },
  { id: "deploy-1", kind: "live_smoke_test", provenance: "live_runtime", finding: "A live deployment smoke test confirmed the documented critical path.", observedAt: "2026-12-04", artifactRef: "ops/smoke-test-2026-12-04.md" },
  { id: "monitor-1", kind: "monitoring_check", provenance: "live_runtime", finding: "The health and alerting checks were exercised in the target runtime.", observedAt: "2026-12-04", artifactRef: "ops/monitoring-check.md" },
  { id: "docs-1", kind: "documentation_review", provenance: "human_review", finding: "Setup, usage, support and limitations documentation were reviewed.", observedAt: "2026-12-04", artifactRef: "README.md" },
  { id: "restore-1", kind: "backup_restore_test", provenance: "live_runtime", finding: "A backup restoration test completed and recorded its outcome.", observedAt: "2026-12-04", artifactRef: "ops/restore-test.md" }
];
const dimensions = {
  productDefinition: { status: "PASS", rationale: "The product scope and intended audience have an inspectable requirements record.", evidenceIds: ["req-1"] },
  coreFunctionality: { status: "PASS", rationale: "The core user workflow has a reproducible feature acceptance record.", evidenceIds: ["feature-1"] },
  automatedTesting: { status: "PASS", rationale: "The required automated test suite has a recorded successful CI run.", evidenceIds: ["ci-1"] },
  securityPrivacy: { status: "PASS", rationale: "Security and privacy review evidence is linked for this product release.", evidenceIds: ["security-1"] },
  deploymentOperations: { status: "PASS", rationale: "A live deployment smoke test is recorded for the target runtime.", evidenceIds: ["deploy-1"] },
  observabilitySupport: { status: "PASS", rationale: "Runtime health, monitoring and alert checks have inspectable records.", evidenceIds: ["monitor-1"] },
  documentationAccessibility: { status: "PASS", rationale: "Product documentation and accessibility review have inspectable records.", evidenceIds: ["docs-1"] },
  recoveryDataPortability: { status: "PASS", rationale: "A backup restore and data recovery exercise has an inspectable record.", evidenceIds: ["restore-1"] }
};
const valid = {
  productName: "Example SaaS",
  productSummary: "A small SaaS product that helps teams coordinate a repeatable workflow.",
  dimensions,
  evidence
};

test("scores eight dimensions and requires hard gates for production review stage", () => {
  const result = scoreSaasReadiness(valid);
  assert.equal(result.status, "PASS");
  assert.equal(result.readinessScore, 100);
  assert.equal(result.readinessStage, "PRODUCTION_READINESS_REVIEW");
  assert.equal(result.hardGatesPassed, 5);
  assert.equal(result.launchAuthorized, false);
  assert.equal(result.deploymentAuthorized, false);
  assert.equal(result.evidenceVerification, "CALLER_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED");
});

test("a high score without every hard gate cannot reach production readiness review", () => {
  const candidate = structuredClone(valid);
  candidate.dimensions.securityPrivacy.status = "BLOCKED";
  assert.equal(scoreSaasReadiness(candidate).readinessScore, 85);
  assert.equal(scoreSaasReadiness(candidate).readinessStage, "PRIVATE_BETA");
});

test("a product with no evidence for key gates remains at prototype stage", () => {
  const candidate = structuredClone(valid);
  for (const key of ["automatedTesting", "securityPrivacy", "deploymentOperations", "observabilitySupport", "recoveryDataPortability"]) {
    candidate.dimensions[key].status = "NOT_TESTED";
    candidate.dimensions[key].evidenceIds = [];
  }
  const result = scoreSaasReadiness(candidate);
  assert.equal(result.readinessScore, 35);
  assert.equal(result.readinessStage, "NOT_READY");
  assert.equal(result.hardGatesPassed, 0);
});

test("rejects a PASS dimension without linked evidence and invalid dimension statuses", () => {
  const noEvidence = structuredClone(valid);
  noEvidence.dimensions.securityPrivacy.evidenceIds = [];
  assert.equal(scoreSaasReadiness(noEvidence).status, "NOT TESTED");
  const badStatus = structuredClone(valid);
  badStatus.dimensions.productDefinition.status = "APPROVED";
  assert.equal(scoreSaasReadiness(badStatus).status, "NOT TESTED");
});

test("rejects malformed, duplicate, unsupported and stale-shaped evidence records", () => {
  assert.equal(scoreSaasReadiness({ ...valid, evidence: [evidence[0], evidence[0]] }).status, "NOT TESTED");
  assert.equal(scoreSaasReadiness({ ...valid, evidence: [{ ...evidence[0], observedAt: "2026-02-31" }] }).status, "NOT TESTED");
  assert.equal(scoreSaasReadiness({ ...valid, evidence: [{ ...evidence[0], kind: "trust_me" }] }).status, "NOT TESTED");
  assert.equal(scoreSaasReadiness({ ...valid, evidence: [{ ...evidence[0], provenance: "unknown" }] }).status, "NOT TESTED");
  assert.equal(scoreSaasReadiness({ ...valid, evidence: [{ ...evidence[0], sourceUrl: "http://example.com" }] }).status, "NOT TESTED");
});

test("rejects weak rationales, invalid evidence references and excessive records", () => {
  const weak = structuredClone(valid);
  weak.dimensions.productDefinition.rationale = "Looks fine";
  assert.equal(scoreSaasReadiness(weak).status, "NOT TESTED");
  const badRef = structuredClone(valid);
  badRef.dimensions.productDefinition.evidenceIds = ["missing"];
  assert.equal(scoreSaasReadiness(badRef).status, "NOT TESTED");
  const tooMany = Array.from({ length: 81 }, (_, index) => ({ ...evidence[0], id: "evidence-" + index }));
  assert.equal(scoreSaasReadiness({ ...valid, evidence: tooMany }).status, "NOT TESTED");
});

test("a score never authorizes launch or deployment and never claims independent verification", () => {
  const result = scoreSaasReadiness(valid);
  assert.equal(result.launchAuthorized, false);
  assert.equal(result.deploymentAuthorized, false);
  assert.equal(result.operationalReadiness, "NOT_INDEPENDENTLY_ESTABLISHED");
  assert.equal(result.evidenceVerification, "CALLER_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED");
});
