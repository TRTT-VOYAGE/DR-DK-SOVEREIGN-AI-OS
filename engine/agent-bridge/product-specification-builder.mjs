const PRIORITIES = new Set(["MUST", "SHOULD", "COULD"]);
const RISK_LEVELS = new Set(["LOW", "MEDIUM", "HIGH"]);
const PLATFORMS = new Set(["web", "mobile", "desktop", "api", "other"]);

function invalid(message) {
  return {
    status: "NOT TESTED",
    specification: null,
    markdown: null,
    completeness: 0,
    reasons: [message],
    launchAuthorized: false,
    deploymentAuthorized: false
  };
}

function cleanText(value, field, min, max) {
  if (typeof value !== "string") return { error: field + " must be a string" };
  const normalized = value.trim().replace(/\s+/g, " ");
  if (normalized.length < min || normalized.length > max) {
    return { error: field + " must contain " + min + " to " + max + " characters" };
  }
  return { value: normalized };
}

function textList(value, field, minItems, maxItems, minLength = 3, maxLength = 500) {
  if (!Array.isArray(value) || value.length < minItems || value.length > maxItems) {
    return { error: field + " must contain " + minItems + " to " + maxItems + " items" };
  }
  const output = [];
  for (let index = 0; index < value.length; index += 1) {
    const result = cleanText(value[index], field + "[" + index + "]", minLength, maxLength);
    if (result.error) return result;
    output.push(result.value);
  }
  return { value: output };
}

function objectList(value, field, minItems, maxItems, validator) {
  if (!Array.isArray(value) || value.length < minItems || value.length > maxItems) {
    return { error: field + " must contain " + minItems + " to " + maxItems + " records" };
  }
  const output = [];
  const ids = new Set();
  for (let index = 0; index < value.length; index += 1) {
    const item = value[index];
    if (!item || typeof item !== "object" || Array.isArray(item)) return { error: field + "[" + index + "] must be an object" };
    const result = validator(item, field + "[" + index + "]");
    if (result.error) return result;
    if (result.value.id) {
      if (ids.has(result.value.id)) return { error: field + " contains duplicate ID " + result.value.id };
      ids.add(result.value.id);
    }
    output.push(result.value);
  }
  return { value: output };
}

function idValue(value, field) {
  if (typeof value !== "string" || !/^[A-Z][A-Z0-9_-]{1,19}$/.test(value.trim())) {
    return { error: field + " must be a stable uppercase identifier (2-20 characters)" };
  }
  return { value: value.trim() };
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function escapeMarkdown(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/[\\`*_{}\[\]<>|]/g, "\\$&").replace(/\n/g, " ");
}

function validateStory(item, field) {
  const id = idValue(item.id, field + ".id"); if (id.error) return id;
  const actor = cleanText(item.actor, field + ".actor", 2, 100); if (actor.error) return actor;
  const need = cleanText(item.need, field + ".need", 5, 300); if (need.error) return need;
  const benefit = cleanText(item.benefit, field + ".benefit", 5, 300); if (benefit.error) return benefit;
  const acceptance = textList(item.acceptanceCriteria, field + ".acceptanceCriteria", 1, 10, 5, 300); if (acceptance.error) return acceptance;
  return { value: { id: id.value, actor: actor.value, need: need.value, benefit: benefit.value, acceptanceCriteria: acceptance.value } };
}

function validateRequirement(item, field) {
  const id = idValue(item.id, field + ".id"); if (id.error) return id;
  const statement = cleanText(item.statement, field + ".statement", 10, 500); if (statement.error) return statement;
  if (!PRIORITIES.has(item.priority)) return { error: field + ".priority must be MUST, SHOULD or COULD" };
  const rationale = cleanText(item.rationale, field + ".rationale", 10, 300); if (rationale.error) return rationale;
  return { value: { id: id.value, statement: statement.value, priority: item.priority, rationale: rationale.value } };
}

function validateNfr(item, field) {
  const id = idValue(item.id, field + ".id"); if (id.error) return id;
  const category = cleanText(item.category, field + ".category", 2, 60); if (category.error) return category;
  const statement = cleanText(item.statement, field + ".statement", 10, 500); if (statement.error) return statement;
  const verification = cleanText(item.verification, field + ".verification", 10, 300); if (verification.error) return verification;
  return { value: { id: id.value, category: category.value, statement: statement.value, verification: verification.value } };
}

function validateMetric(item, field) {
  const name = cleanText(item.name, field + ".name", 2, 100); if (name.error) return name;
  const definition = cleanText(item.definition, field + ".definition", 10, 300); if (definition.error) return definition;
  const target = cleanText(item.target, field + ".target", 1, 120); if (target.error) return target;
  const measurementWindow = cleanText(item.measurementWindow, field + ".measurementWindow", 2, 80); if (measurementWindow.error) return measurementWindow;
  return { value: { name: name.value, definition: definition.value, target: target.value, measurementWindow: measurementWindow.value } };
}

function validateRisk(item, field) {
  const id = idValue(item.id, field + ".id"); if (id.error) return id;
  const description = cleanText(item.description, field + ".description", 10, 400); if (description.error) return description;
  const mitigation = cleanText(item.mitigation, field + ".mitigation", 10, 400); if (mitigation.error) return mitigation;
  if (!RISK_LEVELS.has(item.likelihood) || !RISK_LEVELS.has(item.impact)) return { error: field + " likelihood and impact must be LOW, MEDIUM or HIGH" };
  return { value: { id: id.value, description: description.value, mitigation: mitigation.value, likelihood: item.likelihood, impact: item.impact } };
}

function renderMarkdown(spec) {
  const lines = [
    "# Product Specification: " + escapeMarkdown(spec.productName),
    "",
    "**Status:** Draft specification — owner and engineering review required  ",
    "**Version:** " + escapeMarkdown(spec.version) + "  ",
    "**Prepared date:** " + escapeMarkdown(spec.preparedDate),
    "",
    "## 1. Product summary", "", escapeMarkdown(spec.problemStatement), "",
    "**Target users**", ...spec.targetUsers.map(x => "- " + escapeMarkdown(x)), "",
    "**Value proposition**", "", escapeMarkdown(spec.valueProposition), "",
    "**Primary outcome**", "", escapeMarkdown(spec.primaryOutcome), "",
    "**Platforms**", "", ...spec.platforms.map(x => "- " + escapeMarkdown(x)), "",
    "## 2. Goals and scope", "", "### MVP goals", ...spec.mvpGoals.map(x => "- " + escapeMarkdown(x)), "",
    "### In scope", ...spec.inScope.map(x => "- " + escapeMarkdown(x)), "",
    "### Out of scope", ...spec.outOfScope.map(x => "- " + escapeMarkdown(x)), "",
    "## 3. User stories and acceptance criteria", ""
  ];
  for (const story of spec.userStories) {
    lines.push("### " + escapeMarkdown(story.id), "As " + escapeMarkdown(story.actor) + ", I want " + escapeMarkdown(story.need) + ", so that " + escapeMarkdown(story.benefit) + ".", "", "Acceptance criteria:", ...story.acceptanceCriteria.map(x => "- " + escapeMarkdown(x)), "");
  }
  lines.push("## 4. Functional requirements", "");
  for (const req of spec.functionalRequirements) lines.push("- **" + escapeMarkdown(req.id) + " · " + req.priority + ":** " + escapeMarkdown(req.statement) + " — Rationale: " + escapeMarkdown(req.rationale));
  lines.push("", "## 5. Non-functional requirements", "");
  for (const req of spec.nonFunctionalRequirements) lines.push("- **" + escapeMarkdown(req.id) + " · " + escapeMarkdown(req.category) + ":** " + escapeMarkdown(req.statement) + " — Verification: " + escapeMarkdown(req.verification));
  lines.push("", "## 6. Success metrics", "");
  for (const metric of spec.successMetrics) lines.push("- **" + escapeMarkdown(metric.name) + ":** " + escapeMarkdown(metric.definition) + " Target: " + escapeMarkdown(metric.target) + " Window: " + escapeMarkdown(metric.measurementWindow));
  lines.push("", "## 7. Constraints", ...spec.constraints.map(x => "- " + escapeMarkdown(x)), "", "## 8. Assumptions", ...spec.assumptions.map(x => "- " + escapeMarkdown(x)), "", "## 9. Dependencies", ...spec.dependencies.map(x => "- " + escapeMarkdown(x)), "", "## 10. Risks and mitigations", "");
  if (spec.risks.length === 0) lines.push("- No risks supplied. This is not evidence that no risks exist.");
  for (const risk of spec.risks) lines.push("- **" + escapeMarkdown(risk.id) + " (likelihood " + risk.likelihood + ", impact " + risk.impact + "):** " + escapeMarkdown(risk.description) + " Mitigation: " + escapeMarkdown(risk.mitigation));
  lines.push("", "## 11. Open questions", ...spec.openQuestions.map(x => "- " + escapeMarkdown(x)), "", "## 12. Specification boundaries", "", "- This document contains only caller-supplied product decisions and requirements.", "- Missing requirements are not invented or silently inferred.", "- Technical architecture, estimates, compliance conclusions, security approval, launch approval and deployment approval are not established by this document.", "- Review unresolved questions, assumptions, risks and acceptance criteria before implementation.", "");
  return lines.join("\n");
}

/** Build a structured product specification without inventing requirements or authorizing release. */
export function buildProductSpecification(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return invalid("input must be an object");
  const scalarFields = [
    ["productName", 3, 120], ["problemStatement", 20, 1500],
    ["valueProposition", 20, 500], ["primaryOutcome", 10, 300],
    ["preparedDate", 10, 10], ["version", 1, 30]
  ];
  const scalars = {};
  for (const [field, min, max] of scalarFields) {
    const result = cleanText(input[field], field, min, max);
    if (result.error) return invalid(result.error);
    scalars[field] = result.value;
  }
  if (!validDate(scalars.preparedDate)) return invalid("preparedDate must be a valid YYYY-MM-DD date");
  if (!/^\d+\.\d+(\.\d+)?$/.test(scalars.version)) return invalid("version must use numeric semantic version form such as 0.1 or 1.0.0");

  const listSpecs = [
    ["targetUsers", 1, 12, 3, 120], ["mvpGoals", 1, 12, 5, 300],
    ["inScope", 1, 20, 5, 300], ["outOfScope", 1, 20, 5, 300],
    ["constraints", 0, 20, 3, 500], ["assumptions", 0, 20, 3, 500],
    ["dependencies", 0, 20, 3, 500], ["openQuestions", 0, 20, 3, 500]
  ];
  const lists = {};
  for (const [field, min, max, minLen, maxLen] of listSpecs) {
    const result = input[field] == null && min === 0 ? { value: [] } : textList(input[field], field, min, max, minLen, maxLen);
    if (result.error) return invalid(result.error);
    lists[field] = result.value;
  }
  if (!Array.isArray(input.platforms) || input.platforms.length < 1 || input.platforms.length > 5 || input.platforms.some(x => !PLATFORMS.has(x)) || new Set(input.platforms).size !== input.platforms.length) return invalid("platforms must be unique values from web, mobile, desktop, api, other");

  const collections = [
    ["userStories", 1, 30, validateStory],
    ["functionalRequirements", 1, 40, validateRequirement],
    ["nonFunctionalRequirements", 1, 30, validateNfr],
    ["successMetrics", 1, 15, validateMetric],
    ["risks", 0, 20, validateRisk]
  ];
  const records = {};
  for (const [field, min, max, validator] of collections) {
    const result = input[field] == null && min === 0 ? { value: [] } : objectList(input[field], field, min, max, validator);
    if (result.error) return invalid(result.error);
    records[field] = result.value;
  }

  const specification = {
    ...scalars,
    platforms: [...input.platforms],
    ...lists,
    ...records,
    status: "DRAFT",
    requirementsInvented: false,
    ownerReviewRequired: true,
    launchAuthorized: false,
    deploymentAuthorized: false
  };
  const sections = [specification.targetUsers, specification.mvpGoals, specification.inScope, specification.outOfScope, specification.userStories, specification.functionalRequirements, specification.nonFunctionalRequirements, specification.successMetrics];
  const completeness = Math.round(sections.filter(x => x.length > 0).length / sections.length * 100);
  return {
    status: "PASS",
    specification,
    markdown: renderMarkdown(specification),
    completeness,
    specificationStatus: "DRAFT_REQUIRES_OWNER_AND_ENGINEERING_REVIEW",
    unresolvedQuestionCount: specification.openQuestions.length,
    assumptionCount: specification.assumptions.length,
    riskCount: specification.risks.length,
    requirementsInvented: false,
    launchAuthorized: false,
    deploymentAuthorized: false,
    evidenceBoundary: "ONLY_CALLER_SUPPLIED_INPUTS; NO_EXTERNAL_RESEARCH_OR_INDEPENDENT_VERIFICATION"
  };
}
