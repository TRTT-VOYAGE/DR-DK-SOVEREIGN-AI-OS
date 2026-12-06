const STYLES = new Set(["layered", "modular-monolith", "microservices", "event-driven", "serverless", "client-server", "hybrid", "other"]);
const COMPONENT_KINDS = new Set(["frontend", "api", "service", "worker", "database", "queue", "external", "identity", "storage", "observability", "other"]);
const TRUST_ZONES = new Set(["public", "application", "private", "external"]);
const DATA_CLASSES = new Set(["public", "internal", "confidential", "restricted"]);
const SYNC_MODES = new Set(["sync", "async", "batch"]);
const ID_PATTERN = /^[A-Z][A-Z0-9_-]{1,19}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function failure(message) {
  return {
    status: "NOT TESTED",
    architecture: null,
    markdown: null,
    mermaid: null,
    reasons: [message],
    architectureInvented: false,
    securityApproved: false,
    deploymentAuthorized: false
  };
}

function requiredText(value, field, min, max) {
  if (typeof value !== "string") return { error: field + " must be a string" };
  const normalized = value.trim().replace(/\s+/g, " ");
  if (normalized.length < min || normalized.length > max) return { error: field + " must contain " + min + " to " + max + " characters" };
  return { value: normalized };
}

function optionalList(value, field, max = 20, minLength = 3, maxLength = 500) {
  if (value == null) return { value: [] };
  if (!Array.isArray(value) || value.length > max) return { error: field + " must be an array with at most " + max + " items" };
  const output = [];
  for (let i = 0; i < value.length; i += 1) {
    const item = requiredText(value[i], field + "[" + i + "]", minLength, maxLength);
    if (item.error) return item;
    output.push(item.value);
  }
  return { value: output };
}

function requiredList(value, field, min, max, minLength = 3, maxLength = 500) {
  if (!Array.isArray(value) || value.length < min || value.length > max) return { error: field + " must contain " + min + " to " + max + " items" };
  const output = [];
  for (let i = 0; i < value.length; i += 1) {
    const item = requiredText(value[i], field + "[" + i + "]", minLength, maxLength);
    if (item.error) return item;
    output.push(item.value);
  }
  return { value: output };
}

function identifier(value, field) {
  if (typeof value !== "string" || !ID_PATTERN.test(value.trim())) return { error: field + " must be an uppercase identifier (2-20 characters)" };
  return { value: value.trim() };
}

function enumValue(value, allowed, field) {
  if (!allowed.has(value)) return { error: field + " has an unsupported value" };
  return { value };
}

function recordArray(value, field, min, max, validator) {
  if (!Array.isArray(value) || value.length < min || value.length > max) return { error: field + " must contain " + min + " to " + max + " records" };
  const records = [];
  const ids = new Set();
  for (let i = 0; i < value.length; i += 1) {
    if (!value[i] || typeof value[i] !== "object" || Array.isArray(value[i])) return { error: field + "[" + i + "] must be an object" };
    const result = validator(value[i], field + "[" + i + "]");
    if (result.error) return result;
    if (result.value.id) {
      if (ids.has(result.value.id)) return { error: field + " contains duplicate identifier " + result.value.id };
      ids.add(result.value.id);
    }
    records.push(result.value);
  }
  return { value: records };
}

function validDate(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function safeMarkdown(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/[\\`*_{}\[\]<>|]/g, "\\$&").replace(/\n/g, " ");
}

function diagramText(value) {
  return String(value).replace(/["\r\n\[\]{}<>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}

function validateComponent(item, field) {
  const id = identifier(item.id, field + ".id"); if (id.error) return id;
  const name = requiredText(item.name, field + ".name", 2, 100); if (name.error) return name;
  const responsibility = requiredText(item.responsibility, field + ".responsibility", 10, 400); if (responsibility.error) return responsibility;
  const kind = enumValue(item.kind, COMPONENT_KINDS, field + ".kind"); if (kind.error) return kind;
  const trustZone = enumValue(item.trustZone, TRUST_ZONES, field + ".trustZone"); if (trustZone.error) return trustZone;
  const deploymentTarget = requiredText(item.deploymentTarget, field + ".deploymentTarget", 2, 120); if (deploymentTarget.error) return deploymentTarget;
  return { value: { id: id.value, name: name.value, responsibility: responsibility.value, kind: kind.value, trustZone: trustZone.value, deploymentTarget: deploymentTarget.value } };
}

function validateConnection(item, field) {
  const id = identifier(item.id, field + ".id"); if (id.error) return id;
  const from = identifier(item.from, field + ".from"); if (from.error) return from;
  const to = identifier(item.to, field + ".to"); if (to.error) return to;
  if (from.value === to.value) return { error: field + " cannot connect a component to itself" };
  const protocol = requiredText(item.protocol, field + ".protocol", 2, 80); if (protocol.error) return protocol;
  const dataDescription = requiredText(item.dataDescription, field + ".dataDescription", 5, 300); if (dataDescription.error) return dataDescription;
  const authentication = requiredText(item.authentication, field + ".authentication", 5, 200); if (authentication.error) return authentication;
  const encryption = requiredText(item.encryption, field + ".encryption", 5, 200); if (encryption.error) return encryption;
  const failureBehavior = requiredText(item.failureBehavior, field + ".failureBehavior", 5, 300); if (failureBehavior.error) return failureBehavior;
  const mode = enumValue(item.mode, SYNC_MODES, field + ".mode"); if (mode.error) return mode;
  return { value: { id: id.value, from: from.value, to: to.value, protocol: protocol.value, dataDescription: dataDescription.value, authentication: authentication.value, encryption: encryption.value, failureBehavior: failureBehavior.value, mode: mode.value } };
}

function validateStore(item, field) {
  const id = identifier(item.id, field + ".id"); if (id.error) return id;
  const name = requiredText(item.name, field + ".name", 2, 100); if (name.error) return name;
  const ownerComponentId = identifier(item.ownerComponentId, field + ".ownerComponentId"); if (ownerComponentId.error) return ownerComponentId;
  const classification = enumValue(item.classification, DATA_CLASSES, field + ".classification"); if (classification.error) return classification;
  const dataTypes = requiredList(item.dataTypes, field + ".dataTypes", 1, 12, 2, 120); if (dataTypes.error) return dataTypes;
  const retention = requiredText(item.retention, field + ".retention", 3, 160); if (retention.error) return retention;
  const encryptionAtRest = requiredText(item.encryptionAtRest, field + ".encryptionAtRest", 5, 200); if (encryptionAtRest.error) return encryptionAtRest;
  const backupStrategy = requiredText(item.backupStrategy, field + ".backupStrategy", 5, 200); if (backupStrategy.error) return backupStrategy;
  const residency = requiredText(item.residency, field + ".residency", 2, 120); if (residency.error) return residency;
  return { value: { id: id.value, name: name.value, ownerComponentId: ownerComponentId.value, classification: classification.value, dataTypes: dataTypes.value, retention: retention.value, encryptionAtRest: encryptionAtRest.value, backupStrategy: backupStrategy.value, residency: residency.value } };
}

function validateSecurity(item, field) {
  const id = identifier(item.id, field + ".id"); if (id.error) return id;
  const control = requiredText(item.control, field + ".control", 5, 300); if (control.error) return control;
  const appliesTo = requiredList(item.appliesTo, field + ".appliesTo", 1, 20, 2, 20); if (appliesTo.error) return appliesTo;
  const verification = requiredText(item.verification, field + ".verification", 5, 300); if (verification.error) return verification;
  return { value: { id: id.value, control: control.value, appliesTo: appliesTo.value, verification: verification.value } };
}

function validateDeployment(item, field) {
  const id = identifier(item.id, field + ".id"); if (id.error) return id;
  const name = requiredText(item.name, field + ".name", 2, 100); if (name.error) return name;
  const componentIds = requiredList(item.componentIds, field + ".componentIds", 1, 30, 2, 20); if (componentIds.error) return componentIds;
  const environment = requiredText(item.environment, field + ".environment", 2, 100); if (environment.error) return environment;
  const scaling = requiredText(item.scaling, field + ".scaling", 5, 200); if (scaling.error) return scaling;
  const secretsManagement = requiredText(item.secretsManagement, field + ".secretsManagement", 5, 200); if (secretsManagement.error) return secretsManagement;
  const rollback = requiredText(item.rollback, field + ".rollback", 5, 200); if (rollback.error) return rollback;
  return { value: { id: id.value, name: name.value, componentIds: componentIds.value, environment: environment.value, scaling: scaling.value, secretsManagement: secretsManagement.value, rollback: rollback.value } };
}

function validateQuality(item, field) {
  const id = identifier(item.id, field + ".id"); if (id.error) return id;
  const attribute = requiredText(item.attribute, field + ".attribute", 2, 80); if (attribute.error) return attribute;
  const target = requiredText(item.target, field + ".target", 5, 200); if (target.error) return target;
  const verification = requiredText(item.verification, field + ".verification", 5, 300); if (verification.error) return verification;
  return { value: { id: id.value, attribute: attribute.value, target: target.value, verification: verification.value } };
}

function validateDecision(item, field) {
  const id = identifier(item.id, field + ".id"); if (id.error) return id;
  const title = requiredText(item.title, field + ".title", 3, 120); if (title.error) return title;
  const decision = requiredText(item.decision, field + ".decision", 10, 400); if (decision.error) return decision;
  const rationale = requiredText(item.rationale, field + ".rationale", 10, 400); if (rationale.error) return rationale;
  const alternatives = optionalList(item.alternatives, field + ".alternatives", 10, 3, 200); if (alternatives.error) return alternatives;
  return { value: { id: id.value, title: title.value, decision: decision.value, rationale: rationale.value, alternatives: alternatives.value } };
}

function renderMermaid(architecture) {
  const lines = ["flowchart LR"];
  for (const component of architecture.components) {
    const label = diagramText(component.name + " (" + component.kind + ") / " + component.trustZone);
    lines.push("  " + component.id + "[\"" + label + "\"]");
  }
  for (const connection of architecture.connections) {
    const label = diagramText(connection.protocol + " / " + connection.mode);
    lines.push("  " + connection.from + " -->|\"" + label + "\"| " + connection.to);
  }
  return lines.join("\n");
}

function renderMarkdown(architecture, mermaid) {
  const lines = [
    "# Architecture Design: " + safeMarkdown(architecture.systemName),
    "",
    "**Status:** Draft architecture — owner, engineering and security review required  ",
    "**Version:** " + safeMarkdown(architecture.version) + "  ",
    "**Prepared date:** " + architecture.preparedDate + "  ",
    "**Style:** " + architecture.architectureStyle,
    "",
    "## 1. Purpose and context", "",
    safeMarkdown(architecture.purpose), "",
    "### Context", "", safeMarkdown(architecture.context), "",
    "### Users", ...architecture.users.map(x => "- " + safeMarkdown(x)), "",
    "## 2. Component architecture", "",
    "| ID | Component | Kind | Trust zone | Deployment target | Responsibility |",
    "|---|---|---|---|---|---|"
  ];
  for (const c of architecture.components) lines.push("| " + c.id + " | " + safeMarkdown(c.name) + " | " + c.kind + " | " + c.trustZone + " | " + safeMarkdown(c.deploymentTarget) + " | " + safeMarkdown(c.responsibility) + " |");
  lines.push("", "## 3. Component interactions", "");
  if (architecture.connections.length === 0) lines.push("- No connections supplied; this is not evidence that components operate independently.");
  for (const c of architecture.connections) lines.push("- **" + c.id + ": " + c.from + " → " + c.to + "** via " + safeMarkdown(c.protocol) + " (" + c.mode + "). Data: " + safeMarkdown(c.dataDescription) + ". Authentication: " + safeMarkdown(c.authentication) + ". Encryption: " + safeMarkdown(c.encryption) + ". Failure behavior: " + safeMarkdown(c.failureBehavior) + ".");
  lines.push("", "## 4. Architecture diagram", "", "```mermaid", mermaid, "```", "", "## 5. Data stores and classification", "");
  if (architecture.dataStores.length === 0) lines.push("- No data stores supplied.");
  for (const s of architecture.dataStores) lines.push("- **" + s.id + " — " + safeMarkdown(s.name) + "** (owner: " + s.ownerComponentId + "; classification: " + s.classification + "). Data: " + s.dataTypes.map(safeMarkdown).join(", ") + ". Retention: " + safeMarkdown(s.retention) + ". At-rest protection: " + safeMarkdown(s.encryptionAtRest) + ". Backup: " + safeMarkdown(s.backupStrategy) + ". Residency: " + safeMarkdown(s.residency) + ".");
  lines.push("", "## 6. Security controls", "");
  for (const s of architecture.securityControls) lines.push("- **" + s.id + ":** " + safeMarkdown(s.control) + " Applies to: " + s.appliesTo.join(", ") + ". Verification: " + safeMarkdown(s.verification) + ".");
  lines.push("", "## 7. Deployment topology", "");
  for (const d of architecture.deploymentUnits) lines.push("- **" + d.id + " — " + safeMarkdown(d.name) + "** components: " + d.componentIds.join(", ") + ". Environment: " + safeMarkdown(d.environment) + ". Scaling: " + safeMarkdown(d.scaling) + ". Secrets: " + safeMarkdown(d.secretsManagement) + ". Rollback: " + safeMarkdown(d.rollback) + ".");
  lines.push("", "## 8. Quality attributes", "");
  for (const q of architecture.qualityAttributes) lines.push("- **" + q.id + " — " + safeMarkdown(q.attribute) + ":** " + safeMarkdown(q.target) + " Verification: " + safeMarkdown(q.verification) + ".");
  lines.push("", "## 9. Architecture decisions", "");
  if (architecture.decisions.length === 0) lines.push("- No architecture decisions supplied; design choices remain unresolved.");
  for (const d of architecture.decisions) lines.push("- **" + d.id + " — " + safeMarkdown(d.title) + ":** " + safeMarkdown(d.decision) + " Rationale: " + safeMarkdown(d.rationale) + (d.alternatives.length ? " Alternatives considered: " + d.alternatives.map(safeMarkdown).join("; ") + "." : ""));
  lines.push("", "## 10. Assumptions", ...architecture.assumptions.map(x => "- " + safeMarkdown(x)), "", "## 11. Risks", "");
  if (architecture.risks.length === 0) lines.push("- No risks supplied. This is not evidence that no risks exist.");
  for (const r of architecture.risks) lines.push("- " + safeMarkdown(r));
  lines.push("", "## 12. Open questions", "");
  if (architecture.openQuestions.length === 0) lines.push("- No open questions supplied. Review completeness before implementation.");
  for (const q of architecture.openQuestions) lines.push("- " + safeMarkdown(q));
  lines.push("", "## 13. Review boundaries", "", "- Architecture content is derived only from caller-supplied inputs.", "- Missing components, interfaces, security controls, deployment decisions and requirements are not inferred.", "- This document is not a security assessment, threat model, capacity plan, cost estimate, compliance determination or production deployment plan.", "- Security approval and deployment authorization are not granted.", "- Owner, engineering and security review are required before implementation.", "");
  return lines.join("\n");
}

/** Generate an architecture draft and diagram from explicit, caller-supplied decisions only. */
export function generateArchitecture(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return failure("input must be an object");
  const scalars = {};
  for (const [field, min, max] of [
    ["systemName", 3, 120], ["purpose", 20, 1200], ["context", 10, 1200],
    ["preparedDate", 10, 10], ["version", 1, 30]
  ]) {
    const result = requiredText(input[field], field, min, max);
    if (result.error) return failure(result.error);
    scalars[field] = result.value;
  }
  if (!validDate(scalars.preparedDate)) return failure("preparedDate must be a valid YYYY-MM-DD date");
  if (!/^\d+\.\d+(\.\d+)?$/.test(scalars.version)) return failure("version must use numeric semantic version form such as 0.1 or 1.0.0");
  const style = enumValue(input.architectureStyle, STYLES, "architectureStyle");
  if (style.error) return failure(style.error);
  const users = requiredList(input.users, "users", 1, 12, 3, 120);
  if (users.error) return failure(users.error);

  const definitions = [
    ["components", 1, 30, validateComponent],
    ["connections", 0, 60, validateConnection],
    ["dataStores", 0, 20, validateStore],
    ["securityControls", 1, 30, validateSecurity],
    ["deploymentUnits", 1, 20, validateDeployment],
    ["qualityAttributes", 1, 20, validateQuality],
    ["decisions", 0, 20, validateDecision]
  ];
  const collections = {};
  for (const [field, min, max, validator] of definitions) {
    const result = recordArray(input[field] == null && min === 0 ? [] : input[field], field, min, max, validator);
    if (result.error) return failure(result.error);
    collections[field] = result.value;
  }
  const assumptions = optionalList(input.assumptions, "assumptions");
  if (assumptions.error) return failure(assumptions.error);
  const risks = optionalList(input.risks, "risks");
  if (risks.error) return failure(risks.error);
  const openQuestions = optionalList(input.openQuestions, "openQuestions");
  if (openQuestions.error) return failure(openQuestions.error);

  const componentIds = new Set(collections.components.map(x => x.id));
  const allRecordIds = [];
  for (const field of ["components", "connections", "dataStores", "securityControls", "deploymentUnits", "qualityAttributes", "decisions"]) {
    for (const item of collections[field]) allRecordIds.push(item.id);
  }
  if (new Set(allRecordIds).size !== allRecordIds.length) return failure("record identifiers must be unique across all architecture collections");
  for (const connection of collections.connections) {
    if (!componentIds.has(connection.from) || !componentIds.has(connection.to)) return failure("connection " + connection.id + " references an unknown component");
  }
  for (const store of collections.dataStores) if (!componentIds.has(store.ownerComponentId)) return failure("data store " + store.id + " references an unknown owner component");
  for (const control of collections.securityControls) {
    if (control.appliesTo.some(id => !componentIds.has(id))) return failure("security control " + control.id + " references an unknown component");
  }
  for (const unit of collections.deploymentUnits) {
    if (unit.componentIds.some(id => !componentIds.has(id))) return failure("deployment unit " + unit.id + " references an unknown component");
  }

  const architecture = {
    ...scalars,
    architectureStyle: style.value,
    users: users.value,
    ...collections,
    assumptions: assumptions.value,
    risks: risks.value,
    openQuestions: openQuestions.value,
    status: "DRAFT",
    architectureInvented: false,
    securityApproved: false,
    deploymentAuthorized: false
  };
  const mermaid = renderMermaid(architecture);
  const markdown = renderMarkdown(architecture, mermaid);
  const requiredSections = [architecture.components, architecture.securityControls, architecture.deploymentUnits, architecture.qualityAttributes, architecture.users];
  const completeness = Math.round(requiredSections.filter(x => x.length > 0).length / requiredSections.length * 100);
  return {
    status: "PASS",
    architecture,
    markdown,
    mermaid,
    completeness,
    architectureStatus: "DRAFT_REQUIRES_OWNER_ENGINEERING_AND_SECURITY_REVIEW",
    componentCount: architecture.components.length,
    connectionCount: architecture.connections.length,
    dataStoreCount: architecture.dataStores.length,
    securityControlCount: architecture.securityControls.length,
    deploymentUnitCount: architecture.deploymentUnits.length,
    decisionCount: architecture.decisions.length,
    architectureInvented: false,
    securityApproved: false,
    deploymentAuthorized: false,
    evidenceBoundary: "ONLY_CALLER_SUPPLIED_INPUTS; NO_EXTERNAL_RESEARCH_OR_INDEPENDENT_VERIFICATION"
  };
}
