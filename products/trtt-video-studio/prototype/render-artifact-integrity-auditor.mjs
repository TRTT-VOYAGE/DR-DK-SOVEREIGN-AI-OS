/**
 * Read-only render artifact integrity auditor.
 *
 * Compares tenant-scoped artifact metadata, storage bytes and provenance
 * manifests. Findings are recorded through an append-only adapter. This
 * service never repairs, deletes, re-publishes or changes artifact state.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const HASH = /^[a-f0-9]{64}$/;
const MAX_BATCH = 200;
export class RenderArtifactAuditError extends Error {
  constructor(message, code = "RENDER_ARTIFACT_AUDIT_ERROR") { super(message); this.name = "RenderArtifactAuditError"; this.code = code; }
}
function id(value, label) { if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid."); return value; }
function hash(value, label) { if (typeof value !== "string" || !HASH.test(value)) throw new TypeError(label + " must be SHA-256 hex."); return value; }
function requireMethods(target, methods, label) { if (!target || methods.some(name => typeof target[name] !== "function")) throw new TypeError(label + " adapter is incomplete."); }
function safeKey(value) {
  if (typeof value !== "string" || !value || value.length > 512 || value.startsWith("/") || value.includes("\\") ||
      value.split("/").some(part => !part || part === "." || part === "..")) throw new TypeError("Artifact object key is unsafe.");
  return value;
}
async function mapLimit(items, limit, work) {
  const results = new Array(items.length);
  let cursor = 0;
  async function runner() {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      results[index] = await work(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, runner));
  return results;
}
export function createRenderArtifactIntegrityAuditor({ repository, storage, manifestVerifier, findings, clock = () => Date.now(), concurrency = 4, maxBatch = 100 } = {}) {
  requireMethods(repository, ["listPublishedArtifacts"], "Artifact repository");
  requireMethods(storage, ["inspectObject"], "Private object storage");
  requireMethods(manifestVerifier, ["verify"], "Provenance verifier");
  requireMethods(findings, ["append"], "Append-only finding log");
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  if (!Number.isSafeInteger(concurrency) || concurrency < 1 || concurrency > 16) throw new RangeError("Audit concurrency must be between 1 and 16.");
  if (!Number.isSafeInteger(maxBatch) || maxBatch < 1 || maxBatch > MAX_BATCH) throw new RangeError("Audit batch limit is invalid.");

  async function verifyOne(tenantId, artifact) {
    const artifactId = id(artifact?.id, "Artifact id");
    const findingsList = [];
    function add(code, severity = "high") { findingsList.push(Object.freeze({ artifactId, code, severity })); }
    if (artifact.tenantId !== tenantId) add("TENANT_METADATA_MISMATCH", "critical");
    if (artifact.status !== "published") add("ARTIFACT_NOT_PUBLISHED");
    let objectKey;
    try { objectKey = safeKey(artifact.objectKey); } catch { add("UNSAFE_OBJECT_KEY", "critical"); }
    let expectedHash;
    try { expectedHash = hash(artifact.checksum, "Artifact checksum"); } catch { add("INVALID_ARTIFACT_CHECKSUM", "critical"); }
    if (!Number.isSafeInteger(artifact.size) || artifact.size < 1) add("INVALID_ARTIFACT_SIZE", "critical");
    let manifest;
    try {
      if (!artifact.manifest || typeof artifact.manifest !== "object") throw new Error("manifest missing");
      const verified = await manifestVerifier.verify(artifact.manifest);
      if (verified?.valid !== true) throw new Error("manifest verification failed");
      manifest = artifact.manifest;
      if (manifest.tenantId !== tenantId || manifest.projectId !== artifact.projectId || manifest.renderJobId !== artifact.jobId) {
        add("MANIFEST_SCOPE_MISMATCH", "critical");
      }
      if (manifest.output?.checksum !== expectedHash || manifest.output?.size !== artifact.size) add("MANIFEST_OUTPUT_MISMATCH", "critical");
    } catch { add("INVALID_PROVENANCE_MANIFEST", "critical"); }
    if (objectKey && expectedHash && Number.isSafeInteger(artifact.size) && artifact.size > 0) {
      try {
        const actual = await storage.inspectObject({ key: objectKey });
        if (actual?.checksum !== expectedHash) add("STORAGE_CHECKSUM_MISMATCH", "critical");
        if (actual?.size !== artifact.size) add("STORAGE_SIZE_MISMATCH", "critical");
      } catch { add("STORAGE_OBJECT_UNAVAILABLE", "high"); }
    }
    const result = Object.freeze({
      artifactId, tenantId, projectId: artifact.projectId ?? null,
      status: findingsList.length ? "integrity_issue" : "verified",
      findingCount: findingsList.length,
      findings: Object.freeze(findingsList)
    });
    if (findingsList.length) {
      await findings.append({
        tenantId, artifactId, checkedAt: new Date(clock()).toISOString(),
        findings: findingsList.map(item => ({ code: item.code, severity: item.severity }))
      });
    }
    return result;
  }

  async function audit({ tenantId, projectId, limit = 50 } = {}) {
    const tenant = id(tenantId, "Tenant id");
    const project = projectId === undefined ? undefined : id(projectId, "Project id");
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > maxBatch) throw new RangeError("Audit limit is outside the configured batch bound.");
    const artifacts = await repository.listPublishedArtifacts({ tenantId: tenant, projectId: project, limit });
    if (!Array.isArray(artifacts) || artifacts.length > limit) throw new RenderArtifactAuditError("Artifact repository returned an invalid batch.", "INVALID_ARTIFACT_BATCH");
    const results = await mapLimit(artifacts, concurrency, artifact => verifyOne(tenant, artifact));
    const issueCount = results.filter(result => result.status === "integrity_issue").length;
    const findingCount = results.reduce((sum, result) => sum + result.findingCount, 0);
    return Object.freeze({
      tenantId: tenant, projectId: project ?? null,
      checkedAt: new Date(clock()).toISOString(),
      checked: results.length, verified: results.length - issueCount,
      integrityIssues: issueCount, findingCount,
      status: issueCount ? "attention_required" : "verified",
      results: Object.freeze(results)
    });
  }
  return Object.freeze({ audit });
}
