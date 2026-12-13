import test from "node:test";
import assert from "node:assert/strict";
import { buildProductSpecification } from "../../engine/agent-bridge/product-specification-builder.mjs";

const valid = {
  productName: "Offline Team Planner",
  problemStatement: "Small teams lose track of recurring work when network access is unreliable.",
  valueProposition: "A local-first planner keeps team workflows usable during connectivity outages.",
  primaryOutcome: "Teams can coordinate recurring work offline and sync later.",
  preparedDate: "2026-12-06",
  version: "0.1.0",
  platforms: ["web", "mobile"],
  targetUsers: ["Small distributed teams"],
  mvpGoals: ["Create and complete a recurring task without network access"],
  inScope: ["Create, edit and complete tasks locally"],
  outOfScope: ["Third-party calendar integrations"],
  userStories: [{ id: "US-01", actor: "a team member", need: "to create a task while offline", benefit: "work can continue during an outage", acceptanceCriteria: ["A task can be saved without a network connection", "The saved task remains visible after app restart"] }],
  functionalRequirements: [{ id: "FR-01", statement: "The application shall persist task changes locally while offline.", priority: "MUST", rationale: "Offline persistence is the central user requirement." }],
  nonFunctionalRequirements: [{ id: "NFR-01", category: "Reliability", statement: "Local task writes shall survive a normal application restart.", verification: "Automated restart test confirms persisted task records." }],
  successMetrics: [{ name: "Offline task completion", definition: "Share of attempted offline task operations saved successfully.", target: "At least 99% in the test suite", measurementWindow: "Per release candidate test run" }],
  constraints: ["Initial release must support local-only operation"],
  assumptions: ["Users have a supported device with local storage"],
  dependencies: ["A local persistence layer"],
  risks: [{ id: "R-01", description: "Conflicting edits may occur when multiple devices reconnect.", mitigation: "Define and test a conflict resolution policy before sync is introduced.", likelihood: "MEDIUM", impact: "HIGH" }],
  openQuestions: ["Which conflict resolution policy should a future sync release use?"]
};

test("builds a structured, traceable draft and Markdown without launch authority", () => {
  const result = buildProductSpecification(valid);
  assert.equal(result.status, "PASS");
  assert.equal(result.specificationStatus, "DRAFT_REQUIRES_OWNER_AND_ENGINEERING_REVIEW");
  assert.equal(result.specification.productName, "Offline Team Planner");
  assert.equal(result.specification.userStories[0].id, "US-01");
  assert.match(result.markdown, /## 4\. Functional requirements/);
  assert.match(result.markdown, /## 10\. Risks and mitigations/);
  assert.equal(result.requirementsInvented, false);
  assert.equal(result.launchAuthorized, false);
  assert.equal(result.deploymentAuthorized, false);
});

test("rejects missing product definition and required scope", () => {
  assert.equal(buildProductSpecification({ ...valid, problemStatement: "too short" }).status, "NOT TESTED");
  assert.equal(buildProductSpecification({ ...valid, inScope: [] }).status, "NOT TESTED");
  assert.equal(buildProductSpecification({ ...valid, platforms: ["web", "web"] }).status, "NOT TESTED");
});

test("rejects duplicate IDs, unsupported priorities and malformed acceptance criteria", () => {
  const duplicate = structuredClone(valid);
  duplicate.functionalRequirements.push({ ...duplicate.functionalRequirements[0] });
  assert.equal(buildProductSpecification(duplicate).status, "NOT TESTED");
  const priority = structuredClone(valid);
  priority.functionalRequirements[0].priority = "URGENT";
  assert.equal(buildProductSpecification(priority).status, "NOT TESTED");
  const story = structuredClone(valid);
  story.userStories[0].acceptanceCriteria = [];
  assert.equal(buildProductSpecification(story).status, "NOT TESTED");
});

test("rejects malformed dates, versions and risk levels", () => {
  assert.equal(buildProductSpecification({ ...valid, preparedDate: "2026-02-31" }).status, "NOT TESTED");
  assert.equal(buildProductSpecification({ ...valid, version: "next" }).status, "NOT TESTED");
  const risk = structuredClone(valid);
  risk.risks[0].impact = "CATASTROPHIC";
  assert.equal(buildProductSpecification(risk).status, "NOT TESTED");
});

test("does not infer requirements or invent risk-free status when risks are omitted", () => {
  const candidate = structuredClone(valid);
  candidate.risks = [];
  candidate.assumptions = [];
  candidate.openQuestions = [];
  const result = buildProductSpecification(candidate);
  assert.equal(result.status, "PASS");
  assert.equal(result.specification.risks.length, 0);
  assert.match(result.markdown, /No risks supplied\. This is not evidence that no risks exist\./);
  assert.equal(result.evidenceBoundary, "ONLY_CALLER_SUPPLIED_INPUTS; NO_EXTERNAL_RESEARCH_OR_INDEPENDENT_VERIFICATION");
});

test("escapes user-supplied Markdown control characters in rendered content", () => {
  const candidate = structuredClone(valid);
  candidate.productName = "Planner [Beta] *Draft*";
  const result = buildProductSpecification(candidate);
  assert.ok(result.markdown.includes("Planner \\[Beta\\] \\*Draft\\*"));
});
