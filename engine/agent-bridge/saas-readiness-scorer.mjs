const DIMENSIONS = Object.freeze({
  productDefinition: 10,
  coreFunctionality: 20,
  automatedTesting: 15,
  securityPrivacy: 15,
  deploymentOperations: 15,
  observabilitySupport: 10,
  documentationAccessibility: 5,
  recoveryDataPortability: 10
});
const HARD_GATES = Object.freeze([
  "automatedTesting",
  "securityPrivacy",
  "deploymentOperations",
  "observabilitySupport",
  "recoveryDataPortability"
]);
const EVIDENCE_KINDS = new Set([
  "requirements_review", "feature_test", "automated_test_run", "security_review",
  "privacy_review", "live_smoke_test", "deployment_record", "monitoring_check",
  "incident_runbook_review", "backup_restore_test", "data_export_test",
  "accessibility_review", "documentation_review", "human_acceptance_review"
]);
const EVIDENCE_PROVENANCE = new Set([
  "repository_artifact", "automated_ci", "live_runtime", "human_review", "self_reported"
]);
const VALID_STATUSES = new Set(["PASS", "FAIL", "BLOCKED", "NOT_TESTED"]);

function invalid(message) {
  return {
    status: "NOT TESTED",
    readinessScore: null,
    readinessStage: "NOT_ASSESSED",
    launchAuthorized: false,
    reasons: [message]
  };
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

/**
 * Evaluate a SaaS readiness dossier supplied by the caller.
 * Evidence provenance and claims are shape-checked, never independently verified.
 * This scorer never authorizes launch or deployment.
 */
export function scoreSaasReadiness({ productName, productSummary, dimensions, evidence = [] } = {}) {
  if (typeof productName !== "string" || productName.trim().length < 3 || productName.trim().length > 120) {
    return invalid("productName must contain 3 to 120 characters");
  }
  if (typeof productSummary !== "string" || productSummary.trim().length < 20 || productSummary.length > 2000) {
    return invalid("productSummary must contain 20 to 2000 characters");
  }
  if (!dimensions || typeof dimensions !== "object" || Array.isArray(dimensions)) {
    return invalid("eight readiness dimensions are required");
  }
  if (!Array.isArray(evidence) || evidence.length > 80) {
    return invalid("evidence must be an array containing at most 80 records");
  }

  const evidenceById = new Map();
  for (const item of evidence) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return invalid("each evidence record must be an object");
    if (typeof item.id !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,39}$/.test(item.id) || evidenceById.has(item.id)) {
      return invalid("evidence IDs must be unique safe identifiers");
    }
    if (!EVIDENCE_KINDS.has(item.kind)) return invalid("unsupported evidence kind for " + item.id);
    if (!EVIDENCE_PROVENANCE.has(item.provenance)) return invalid("unsupported evidence provenance for " + item.id);
    if (typeof item.finding !== "string" || item.finding.trim().length < 10 || item.finding.length > 500) {
      return invalid("evidence finding for " + item.id + " must contain 10 to 500 characters");
    }
    if (!validDate(item.observedAt)) return invalid("evidence observedAt for " + item.id + " must be a valid YYYY-MM-DD date");
    if (typeof item.artifactRef !== "string" || item.artifactRef.trim().length < 3 || item.artifactRef.length > 500) {
      return invalid("evidence artifactRef for " + item.id + " must identify an inspectable artifact or record");
    }
    if (item.sourceUrl != null && (typeof item.sourceUrl !== "string" || item.sourceUrl.length > 2048 || !/^https:\/\//i.test(item.sourceUrl))) {
      return invalid("evidence sourceUrl for " + item.id + " must be an HTTPS URL");
    }
    evidenceById.set(item.id, item);
  }

  let readinessScore = 0;
  let passedDimensions = 0;
  const breakdown = {};
  const blockers = [];
  for (const [key, weight] of Object.entries(DIMENSIONS)) {
    const item = dimensions[key];
    if (!item || typeof item !== "object" || Array.isArray(item) || !VALID_STATUSES.has(item.status)) {
      return invalid(key + " status must be PASS, FAIL, BLOCKED or NOT_TESTED");
    }
    if (typeof item.rationale !== "string" || item.rationale.trim().length < 20 || item.rationale.length > 500) {
      return invalid(key + " rationale must contain 20 to 500 characters");
    }
    if (!Array.isArray(item.evidenceIds) || item.evidenceIds.some(id => typeof id !== "string" || !evidenceById.has(id))) {
      return invalid(key + " evidenceIds must reference supplied evidence records");
    }
    const uniqueIds = [...new Set(item.evidenceIds)];
    if (item.status === "PASS" && uniqueIds.length === 0) {
      return invalid(key + " cannot PASS without at least one linked evidence record");
    }
    const passed = item.status === "PASS";
    const points = passed ? weight : 0;
    readinessScore += points;
    if (passed) passedDimensions += 1;
    if (item.status !== "PASS") blockers.push({ dimension: key, status: item.status, rationale: item.rationale.trim() });
    breakdown[key] = {
      status: item.status,
      weight,
      points,
      evidenceIds: uniqueIds,
      evidenceCount: uniqueIds.length
    };
  }

  const hardGateResults = Object.fromEntries(HARD_GATES.map(key => [key, dimensions[key].status === "PASS"]));
  const allHardGatesPass = Object.values(hardGateResults).every(Boolean);
  let readinessStage = "NOT_READY";
  if (readinessScore >= 90 && allHardGatesPass) readinessStage = "PRODUCTION_READINESS_REVIEW";
  else if (readinessScore >= 90) readinessStage = "RELEASE_CANDIDATE";
  else if (readinessScore >= 75) readinessStage = "PRIVATE_BETA";
  else if (readinessScore >= 60) readinessStage = "INTERNAL_ALPHA";
  else if (readinessScore >= 40) readinessStage = "PROTOTYPE";

  return {
    status: "PASS",
    productName: productName.trim(),
    readinessScore,
    scoreScale: "0-100",
    readinessStage,
    passedDimensions,
    totalDimensions: Object.keys(DIMENSIONS).length,
    evidenceRecordCount: evidence.length,
    evidenceLinkedDimensions: Object.values(breakdown).filter(x => x.evidenceCount > 0).length,
    breakdown,
    hardGates: hardGateResults,
    hardGatesPassed: Object.values(hardGateResults).filter(Boolean).length,
    hardGatesRequired: HARD_GATES.length,
    blockers,
    evidenceVerification: "CALLER_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED",
    operationalReadiness: "NOT_INDEPENDENTLY_ESTABLISHED",
    launchAuthorized: false,
    deploymentAuthorized: false,
    recommendation: readinessStage === "PRODUCTION_READINESS_REVIEW"
      ? "Submit the complete evidence dossier for independent security, operations and owner review; this score is not a launch approval."
      : "Resolve every listed blocker and collect inspectable evidence before advancing the readiness stage.",
    scoringWeights: { ...DIMENSIONS }
  };
}
