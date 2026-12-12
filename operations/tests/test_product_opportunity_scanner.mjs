import test from "node:test";
import assert from "node:assert/strict";
import { scoreProductOpportunity } from "../agent-bridge/product-opportunity-scanner.mjs";

const evidence = [
  { id: "interview-1", type: "customer_interview", finding: "Four target users described this repeated workflow pain.", observedAt: "2026-12-01", sourceUrl: "https://example.com/interview-notes" },
  { id: "competitor-1", type: "competitor_analysis", finding: "Existing alternatives lack the proposed offline workflow.", observedAt: "2026-12-02" },
  { id: "test-1", type: "prototype_test", finding: "A clickable prototype completed the target task in testing.", observedAt: "2026-12-03" },
  { id: "sales-1", type: "sales_signal", finding: "Two interviewees asked about a paid version.", observedAt: "2026-12-04" }
];
const dimensions = {
  painSeverity: { rating: 5, rationale: "Users report that the current workflow causes costly delays.", evidenceIds: ["interview-1"] },
  problemFrequency: { rating: 4, rationale: "The target workflow is repeated several times each week.", evidenceIds: ["interview-1"] },
  willingnessToPay: { rating: 4, rationale: "Some target users expressed interest in a paid version.", evidenceIds: ["sales-1"] },
  audienceReachability: { rating: 3, rationale: "The initial audience can be reached through known communities.", evidenceIds: [] },
  competitiveGap: { rating: 4, rationale: "A competitor review found a gap in offline workflow support.", evidenceIds: ["competitor-1"] },
  buildFeasibility: { rating: 4, rationale: "The prototype indicates the core workflow is technically achievable.", evidenceIds: ["test-1"] }
};
const valid = {
  title: "Offline workflow assistant",
  problem: "Small teams struggle to coordinate recurring work when internet access is unreliable.",
  targetUser: "Small distributed teams",
  outcome: "A local-first tool for coordinating recurring team workflows.",
  dimensions,
  evidence
};

test("scores six weighted dimensions and labels the result as an unverified validation candidate", () => {
  const result = scoreProductOpportunity(valid);
  assert.equal(result.status, "PASS");
  assert.equal(result.score, 82);
  assert.equal(result.decision, "VALIDATION_CANDIDATE");
  assert.equal(result.evidenceCoverage, 83.33);
  assert.equal(result.marketValidation, "NOT_ESTABLISHED");
  assert.equal(result.evidenceVerification, "USER_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED");
  assert.equal(result.breakdown.audienceReachability.evidenceBacked, false);
});

test("holds opportunities with fewer than four evidence-backed dimensions", () => {
  const sparse = structuredClone(valid);
  for (const key of ["problemFrequency", "willingnessToPay", "competitiveGap", "buildFeasibility"]) sparse.dimensions[key].evidenceIds = [];
  assert.equal(scoreProductOpportunity(sparse).decision, "HOLD_FOR_EVIDENCE");
});

test("rejects missing dimensions, invalid ratings and unsupported evidence references", () => {
  assert.equal(scoreProductOpportunity({ ...valid, dimensions: {} }).status, "NOT TESTED");
  const badRating = structuredClone(valid);
  badRating.dimensions.painSeverity.rating = 6;
  assert.equal(scoreProductOpportunity(badRating).status, "NOT TESTED");
  const badRef = structuredClone(valid);
  badRef.dimensions.painSeverity.evidenceIds = ["missing"];
  assert.equal(scoreProductOpportunity(badRef).status, "NOT TESTED");
});

test("rejects malformed, duplicate and unsupported evidence records", () => {
  assert.equal(scoreProductOpportunity({ ...valid, evidence: [{ ...evidence[0], observedAt: "2026-02-31" }] }).status, "NOT TESTED");
  assert.equal(scoreProductOpportunity({ ...valid, evidence: [evidence[0], evidence[0]] }).status, "NOT TESTED");
  assert.equal(scoreProductOpportunity({ ...valid, evidence: [{ ...evidence[0], type: "unverified_hype" }] }).status, "NOT TESTED");
  assert.equal(scoreProductOpportunity({ ...valid, evidence: [{ ...evidence[0], sourceUrl: "http://example.com" }] }).status, "NOT TESTED");
});

test("requires substantive rationales and rejects oversized evidence lists", () => {
  const weak = structuredClone(valid);
  weak.dimensions.painSeverity.rationale = "good";
  assert.equal(scoreProductOpportunity(weak).status, "NOT TESTED");
  const tooMany = Array.from({ length: 41 }, (_, index) => ({ ...evidence[0], id: "evidence-" + index }));
  assert.equal(scoreProductOpportunity({ ...valid, evidence: tooMany }).status, "NOT TESTED");
});

test("does not claim market validation or fetch external sources", () => {
  const result = scoreProductOpportunity(valid);
  assert.equal(result.marketValidation, "NOT_ESTABLISHED");
  assert.equal(result.evidenceVerification, "USER_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED");
  assert.equal(typeof result.recommendation, "string");
});
