const DIMENSIONS = Object.freeze({
  painSeverity: 20,
  problemFrequency: 15,
  willingnessToPay: 20,
  audienceReachability: 10,
  competitiveGap: 15,
  buildFeasibility: 20
});
const EVIDENCE_TYPES = new Set([
  "customer_interview", "survey", "search_trend", "competitor_analysis",
  "sales_signal", "support_signal", "prototype_test", "expert_review"
]);
const URL_PATTERN = /^https:\/\//i;
const MIN_RATIONALE_LENGTH = 20;

function invalid(message) {
  return { status: "NOT TESTED", score: null, reasons: [message] };
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

/**
 * Score a product opportunity from explicitly supplied, inspectable inputs.
 * This function performs no web research and does not verify source claims.
 */
export function scoreProductOpportunity({ title, problem, targetUser, outcome, dimensions, evidence = [] } = {}) {
  for (const [field, value, min, max] of [
    ["title", title, 3, 120],
    ["problem", problem, 20, 2000],
    ["targetUser", targetUser, 3, 240],
    ["outcome", outcome, 10, 500]
  ]) {
    if (typeof value !== "string" || value.trim().length < min || value.trim().length > max) {
      return invalid(field + " must be a string between " + min + " and " + max + " characters");
    }
  }
  if (!dimensions || typeof dimensions !== "object" || Array.isArray(dimensions)) {
    return invalid("six scored dimensions are required");
  }
  if (!Array.isArray(evidence) || evidence.length > 40) {
    return invalid("evidence must be an array containing at most 40 records");
  }

  const evidenceIds = new Set();
  for (const item of evidence) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return invalid("each evidence record must be an object");
    if (typeof item.id !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,39}$/.test(item.id) || evidenceIds.has(item.id)) {
      return invalid("evidence IDs must be unique safe identifiers");
    }
    evidenceIds.add(item.id);
    if (!EVIDENCE_TYPES.has(item.type)) return invalid("unsupported evidence type for " + item.id);
    if (typeof item.finding !== "string" || item.finding.trim().length < 10 || item.finding.length > 500) {
      return invalid("evidence finding for " + item.id + " must contain 10 to 500 characters");
    }
    if (!validDate(item.observedAt)) return invalid("evidence observedAt for " + item.id + " must be a valid YYYY-MM-DD date");
    if (item.sourceUrl != null && (typeof item.sourceUrl !== "string" || item.sourceUrl.length > 2048 || !URL_PATTERN.test(item.sourceUrl))) {
      return invalid("evidence sourceUrl for " + item.id + " must be an HTTPS URL");
    }
  }

  let weightedTotal = 0;
  let evidenceBackedDimensions = 0;
  const breakdown = {};
  for (const [key, weight] of Object.entries(DIMENSIONS)) {
    const item = dimensions[key];
    if (!item || typeof item !== "object" || !Number.isInteger(item.rating) || item.rating < 1 || item.rating > 5) {
      return invalid(key + " rating must be an integer from 1 to 5");
    }
    if (typeof item.rationale !== "string" || item.rationale.trim().length < MIN_RATIONALE_LENGTH || item.rationale.length > 500) {
      return invalid(key + " rationale must contain 20 to 500 characters");
    }
    if (!Array.isArray(item.evidenceIds) || item.evidenceIds.some(id => typeof id !== "string" || !evidenceIds.has(id))) {
      return invalid(key + " evidenceIds must reference supplied evidence records");
    }
    const uniqueIds = [...new Set(item.evidenceIds)];
    const backed = uniqueIds.length > 0;
    if (backed) evidenceBackedDimensions += 1;
    const points = item.rating * weight / 5;
    weightedTotal += points;
    breakdown[key] = {
      rating: item.rating,
      weight,
      points: Number(points.toFixed(2)),
      evidenceIds: uniqueIds,
      evidenceBacked: backed
    };
  }

  const score = Number(weightedTotal.toFixed(2));
  const evidenceCoverage = Number((evidenceBackedDimensions / Object.keys(DIMENSIONS).length * 100).toFixed(2));
  let decision = "LOW_PRIORITY";
  if (evidenceBackedDimensions < 4) decision = "HOLD_FOR_EVIDENCE";
  else if (score >= 70) decision = "VALIDATION_CANDIDATE";
  else if (score >= 55) decision = "RESEARCH_FURTHER";

  return {
    status: "PASS",
    title: title.trim(),
    score,
    scoreScale: "0-100",
    decision,
    evidenceCoverage,
    evidenceBackedDimensions,
    totalDimensions: Object.keys(DIMENSIONS).length,
    breakdown,
    evidenceRecordCount: evidence.length,
    evidenceVerification: "USER_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED",
    marketValidation: "NOT_ESTABLISHED",
    recommendation: decision === "VALIDATION_CANDIDATE"
      ? "Run customer validation and competitor research before committing to an MVP."
      : decision === "RESEARCH_FURTHER"
        ? "Collect stronger evidence and revisit the opportunity score."
        : decision === "HOLD_FOR_EVIDENCE"
          ? "Do not prioritize yet; gather evidence for at least four dimensions."
          : "Keep in the backlog unless new evidence changes the score.",
    scoringWeights: { ...DIMENSIONS }
  };
}
