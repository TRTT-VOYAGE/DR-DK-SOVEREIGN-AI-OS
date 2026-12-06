const SENSITIVITY = new Set(["public", "internal", "confidential", "restricted"]);
const EVIDENCE = new Set(["PASS", "FAIL", "NOT_TESTED"]);
const PROVENANCE = new Set(["caller_verified", "unverified", "not_provided"]);
const MAINTENANCE = new Set(["active", "stale", "unknown"]);
const ID = /^[A-Z][A-Z0-9_-]{1,19}$/;
const HTTPS = /^https:\/\//i;

function resultFailure(message) {
  return { status: "NOT TESTED", rankedTemplates: [], markdown: null, reasons: [message], selectionAuthorized: false, licenseVerified: false };
}
function text(value, field, min = 2, max = 300) {
  if (typeof value !== "string") return { error: field + " must be a string" };
  const normalized = value.trim().replace(/\s+/g, " ");
  if (normalized.length < min || normalized.length > max) return { error: field + " must contain " + min + " to " + max + " characters" };
  return { value: normalized };
}
function list(value, field, min, max, minLength = 2, maxLength = 80) {
  if (!Array.isArray(value) || value.length < min || value.length > max) return { error: field + " must contain " + min + " to " + max + " items" };
  const out = [];
  for (let i = 0; i < value.length; i += 1) {
    const item = text(value[i], field + "[" + i + "]", minLength, maxLength);
    if (item.error) return item;
    if (out.includes(item.value)) return { error: field + " must not contain duplicates" };
    out.push(item.value);
  }
  return { value: out };
}
function boolean(value, field) {
  return typeof value === "boolean" ? { value } : { error: field + " must be a boolean" };
}
function id(value, field) {
  return typeof value === "string" && ID.test(value.trim()) ? { value: value.trim() } : { error: field + " must be an uppercase identifier" };
}
function enumValue(value, allowed, field) {
  return allowed.has(value) ? { value } : { error: field + " has an unsupported value" };
}
function safe(value) {
  return String(value).replace(/[|\r\n]/g, " ").replace(/\s+/g, " ").trim();
}
function scoreTemplate(project, template) {
  const missingRequired = project.requiredCapabilities.filter(x => !template.capabilities.includes(x));
  const capabilityScore = project.requiredCapabilities.length === 0 ? 100 : Math.round((project.requiredCapabilities.length - missingRequired.length) / project.requiredCapabilities.length * 100);
  const preferredScore = project.preferredCapabilities.length === 0 ? 100 : Math.round(project.preferredCapabilities.filter(x => template.capabilities.includes(x)).length / project.preferredCapabilities.length * 100);
  const runtimeScore = template.runtimes.includes(project.runtime) ? 100 : 0;
  const deployScore = template.deploymentTargets.includes(project.deploymentTarget) ? 100 : 0;
  const sensitivityScore = template.dataSensitivitySupport.includes(project.dataSensitivity) ? 100 : 0;
  const databaseScore = !project.needsDatabase || template.includesDatabase ? 100 : 0;
  const authScore = !project.needsAuthentication || template.includesAuthentication ? 100 : 0;
  const testScore = template.testEvidence === "PASS" ? 100 : 0;
  const maintenanceScore = template.maintenanceStatus === "active" ? 100 : 0;
  const score = Math.round(
    capabilityScore * 0.30 + preferredScore * 0.10 + runtimeScore * 0.15 +
    deployScore * 0.10 + sensitivityScore * 0.10 + databaseScore * 0.05 +
    authScore * 0.05 + testScore * 0.10 + maintenanceScore * 0.05
  );
  return { score, capabilityScore, preferredScore, runtimeScore, deployScore, sensitivityScore, databaseScore, authScore, testScore, maintenanceScore, missingRequired };
}
function validateProject(input) {
  const requiredCapabilities = list(input.requiredCapabilities, "project.requiredCapabilities", 0, 30);
  if (requiredCapabilities.error) return requiredCapabilities;
  const preferredCapabilities = input.preferredCapabilities == null ? { value: [] } : list(input.preferredCapabilities, "project.preferredCapabilities", 0, 30);
  if (preferredCapabilities.error) return preferredCapabilities;
  const runtime = text(input.runtime, "project.runtime", 2, 80); if (runtime.error) return runtime;
  const deploymentTarget = text(input.deploymentTarget, "project.deploymentTarget", 2, 100); if (deploymentTarget.error) return deploymentTarget;
  const dataSensitivity = enumValue(input.dataSensitivity, SENSITIVITY, "project.dataSensitivity"); if (dataSensitivity.error) return dataSensitivity;
  const needsDatabase = boolean(input.needsDatabase, "project.needsDatabase"); if (needsDatabase.error) return needsDatabase;
  const needsAuthentication = boolean(input.needsAuthentication, "project.needsAuthentication"); if (needsAuthentication.error) return needsAuthentication;
  const commercialUse = boolean(input.commercialUse, "project.commercialUse"); if (commercialUse.error) return commercialUse;
  const canProvideAttribution = boolean(input.canProvideAttribution, "project.canProvideAttribution"); if (canProvideAttribution.error) return canProvideAttribution;
  const acceptedLicenseIds = list(input.acceptedLicenseIds, "project.acceptedLicenseIds", 1, 30, 2, 80); if (acceptedLicenseIds.error) return acceptedLicenseIds;
  return { value: { requiredCapabilities: requiredCapabilities.value, preferredCapabilities: preferredCapabilities.value, runtime: runtime.value, deploymentTarget: deploymentTarget.value, dataSensitivity: dataSensitivity.value, needsDatabase: needsDatabase.value, needsAuthentication: needsAuthentication.value, commercialUse: commercialUse.value, canProvideAttribution: canProvideAttribution.value, acceptedLicenseIds: acceptedLicenseIds.value } };
}
function validateTemplate(item, field) {
  const templateId = id(item.id, field + ".id"); if (templateId.error) return templateId;
  const name = text(item.name, field + ".name", 2, 100); if (name.error) return name;
  const summary = text(item.summary, field + ".summary", 10, 300); if (summary.error) return summary;
  const capabilities = list(item.capabilities, field + ".capabilities", 0, 40); if (capabilities.error) return capabilities;
  const runtimes = list(item.runtimes, field + ".runtimes", 1, 12); if (runtimes.error) return runtimes;
  const deploymentTargets = list(item.deploymentTargets, field + ".deploymentTargets", 1, 12); if (deploymentTargets.error) return deploymentTargets;
  const dataSensitivitySupport = list(item.dataSensitivitySupport, field + ".dataSensitivitySupport", 1, 4);
  if (dataSensitivitySupport.error || dataSensitivitySupport.value.some(x => !SENSITIVITY.has(x))) return { error: field + ".dataSensitivitySupport contains an unsupported classification" };
  const includesDatabase = boolean(item.includesDatabase, field + ".includesDatabase"); if (includesDatabase.error) return includesDatabase;
  const includesAuthentication = boolean(item.includesAuthentication, field + ".includesAuthentication"); if (includesAuthentication.error) return includesAuthentication;
  const licenseId = text(item.licenseId, field + ".licenseId", 2, 80); if (licenseId.error) return licenseId;
  const commercialUseAllowed = boolean(item.commercialUseAllowed, field + ".commercialUseAllowed"); if (commercialUseAllowed.error) return commercialUseAllowed;
  const modificationAllowed = boolean(item.modificationAllowed, field + ".modificationAllowed"); if (modificationAllowed.error) return modificationAllowed;
  const attributionRequired = boolean(item.attributionRequired, field + ".attributionRequired"); if (attributionRequired.error) return attributionRequired;
  const provenance = enumValue(item.provenance, PROVENANCE, field + ".provenance"); if (provenance.error) return provenance;
  const sourceUrl = text(item.sourceUrl, field + ".sourceUrl", 9, 500); if (sourceUrl.error || !HTTPS.test(sourceUrl.value)) return { error: field + ".sourceUrl must be an HTTPS URL" };
  const testEvidence = enumValue(item.testEvidence, EVIDENCE, field + ".testEvidence"); if (testEvidence.error) return testEvidence;
  const securityReview = enumValue(item.securityReview, EVIDENCE, field + ".securityReview"); if (securityReview.error) return securityReview;
  const maintenanceStatus = enumValue(item.maintenanceStatus, MAINTENANCE, field + ".maintenanceStatus"); if (maintenanceStatus.error) return maintenanceStatus;
  const version = text(item.version, field + ".version", 1, 40); if (version.error) return version;
  return { value: { id: templateId.value, name: name.value, summary: summary.value, capabilities: capabilities.value, runtimes: runtimes.value, deploymentTargets: deploymentTargets.value, dataSensitivitySupport: dataSensitivitySupport.value, includesDatabase: includesDatabase.value, includesAuthentication: includesAuthentication.value, licenseId: licenseId.value, commercialUseAllowed: commercialUseAllowed.value, modificationAllowed: modificationAllowed.value, attributionRequired: attributionRequired.value, provenance: provenance.value, sourceUrl: sourceUrl.value, testEvidence: testEvidence.value, securityReview: securityReview.value, maintenanceStatus: maintenanceStatus.value, version: version.value } };
}
function eligibilityReasons(project, template, score) {
  const reasons = [];
  if (!project.acceptedLicenseIds.includes(template.licenseId)) reasons.push("License is not in the project's caller-supplied accepted-license list");
  if (project.commercialUse && !template.commercialUseAllowed) reasons.push("Commercial use is not allowed by supplied license metadata");
  if (!template.modificationAllowed) reasons.push("Modification is not allowed by supplied license metadata");
  if (template.attributionRequired && !project.canProvideAttribution) reasons.push("Required attribution cannot be supplied under project constraints");
  if (template.provenance !== "caller_verified") reasons.push("Source provenance has not been verified by the caller");
  if (template.testEvidence !== "PASS") reasons.push("Required test evidence is not PASS");
  if (template.securityReview !== "PASS") reasons.push("Security review evidence is not PASS");
  if (template.maintenanceStatus !== "active") reasons.push("Maintenance status is not active");
  if (score.missingRequired.length) reasons.push("Missing required capabilities: " + score.missingRequired.join(", "));
  if (score.runtimeScore === 0) reasons.push("Required runtime is not supported");
  if (score.deployScore === 0) reasons.push("Required deployment target is not supported");
  if (score.sensitivityScore === 0) reasons.push("Required data sensitivity is not supported");
  if (score.databaseScore === 0) reasons.push("Database capability is required but absent");
  if (score.authScore === 0) reasons.push("Authentication capability is required but absent");
  return reasons;
}
function renderMarkdown(project, candidates) {
  const lines = [
    "# Starter Template Assessment",
    "",
    "**Status:** " + (candidates.some(x => x.eligible) ? "Eligible candidates found — owner review required" : "No eligible candidate — do not adopt"),
    "**Evidence boundary:** Caller-supplied metadata only; no independent source or license verification.",
    "",
    "## Project constraints",
    "",
    "- Runtime: " + safe(project.runtime),
    "- Deployment: " + safe(project.deploymentTarget),
    "- Data sensitivity: " + project.dataSensitivity,
    "- Required capabilities: " + (project.requiredCapabilities.map(safe).join(", ") || "None supplied"),
    "- Accepted licenses: " + project.acceptedLicenseIds.map(safe).join(", "),
    "",
    "## Ranked candidates",
    "",
    "| Rank | Template | Score | Eligibility | License | Evidence | Reasons |",
    "|---:|---|---:|---|---|---|---|"
  ];
  if (!candidates.length) lines.push("| — | No templates supplied | — | BLOCKED | — | — | No catalog candidates to assess |");
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    lines.push("| " + (i + 1) + " | " + safe(c.name) + " (" + c.id + ") | " + c.score + " | " + (c.eligible ? "ELIGIBLE" : "BLOCKED") + " | " + safe(c.licenseId) + " | tests " + c.testEvidence + "; security " + c.securityReview + "; provenance " + c.provenance + " | " + safe(c.reasons.join("; ") || "All supplied hard gates passed") + " |");
  }
  lines.push("", "## Decision boundary", "", "- Scores rank only the supplied catalog against the supplied constraints; they are not independent product, security, legal or quality assessments.", "- License metadata, source URLs, provenance, test evidence and maintenance status are caller-supplied and not independently verified.", "- An ELIGIBLE result is a shortlist candidate, not an adoption decision. Review source code, license terms, security posture, dependencies and maintainer activity before use.", "- No repository is cloned, forked, modified or deployed by this selector.", "- No adoption, license compliance, security approval or deployment is authorized.", "");
  return lines.join("\n");
}

/** Rank caller-supplied starter templates; block candidates that fail explicit hard gates. */
export function selectStarterTemplates(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return resultFailure("input must be an object");
  const project = validateProject(input.project || {});
  if (project.error) return resultFailure(project.error);
  if (!Array.isArray(input.templates) || input.templates.length < 1 || input.templates.length > 50) return resultFailure("templates must contain 1 to 50 catalog entries");
  const templates = [];
  const ids = new Set();
  for (let i = 0; i < input.templates.length; i += 1) {
    const item = input.templates[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) return resultFailure("templates[" + i + "] must be an object");
    const validated = validateTemplate(item, "templates[" + i + "]");
    if (validated.error) return resultFailure(validated.error);
    if (ids.has(validated.value.id)) return resultFailure("templates contains duplicate ID " + validated.value.id);
    ids.add(validated.value.id);
    templates.push(validated.value);
  }
  const rankedTemplates = templates.map(template => {
    const score = scoreTemplate(project.value, template);
    const reasons = eligibilityReasons(project.value, template, score);
    return { ...template, ...score, eligible: reasons.length === 0, reasons };
  }).sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.score - a.score || a.id.localeCompare(b.id));
  const eligibleCount = rankedTemplates.filter(x => x.eligible).length;
  return {
    status: eligibleCount ? "PASS" : "BLOCKED",
    project: project.value,
    rankedTemplates,
    eligibleCount,
    blockedCount: rankedTemplates.length - eligibleCount,
    markdown: renderMarkdown(project.value, rankedTemplates),
    selectionAuthorized: false,
    licenseVerified: false,
    evidenceBoundary: "CALLER_SUPPLIED_CATALOG_AND_CONSTRAINTS_ONLY; NO_INDEPENDENT_VERIFICATION"
  };
}
