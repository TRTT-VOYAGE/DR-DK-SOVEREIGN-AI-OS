/**
 * Tenant-scoped render artifact retention service.
 *
 * Retention is a two-phase operation: mark an artifact unavailable first,
 * then remove private storage and finalize the tombstone. Legal holds and
 * explicit retention extensions always override automatic deletion.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const MAX_BATCH = 200;
export class RenderRetentionError extends Error {
  constructor(message, code = "RENDER_RETENTION_ERROR", options = {}) { super(message, options); this.name = "RenderRetentionError"; this.code = code; }
}
function validId(value, label) { if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid."); return value; }
function requireMethods(target, methods, label) { if (!target || methods.some(name => typeof target[name] !== "function")) throw new TypeError(label + " adapter is incomplete."); }
export function createRenderArtifactRetentionService({ repository, storage, clock = () => Date.now(), batchLimit = 50, minimumRetentionMs = 24 * 3600000 } = {}) {
  requireMethods(repository, ["listExpiredArtifacts", "markDeleting", "finalizeDelete", "getArtifact"], "Artifact repository");
  requireMethods(storage, ["deleteObject"], "Private render storage");
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  if (!Number.isSafeInteger(batchLimit) || batchLimit < 1 || batchLimit > MAX_BATCH) throw new RangeError("Retention batch limit is invalid.");
  if (!Number.isSafeInteger(minimumRetentionMs) || minimumRetentionMs < 3600000 || minimumRetentionMs > 365 * 86400000) throw new RangeError("Minimum retention period is invalid.");
  async function deleteOne({ tenantId, artifactId, force = false }) {
    const tenant = validId(tenantId, "Tenant id");
    const artifact = validId(artifactId, "Artifact id");
    const row = await repository.getArtifact({ tenantId: tenant, artifactId: artifact });
    if (!row || row.status === "deleted") return Object.freeze({ artifactId: artifact, status: "not_found" });
    if (row.tenantId !== tenant) throw new RenderRetentionError("Artifact tenant mismatch.", "TENANT_MISMATCH");
    if (row.legalHold === true) return Object.freeze({ artifactId: artifact, status: "held", reason: "LEGAL_HOLD" });
    const created = Date.parse(row.createdAt);
    const retainedUntil = Math.max(Date.parse(row.retentionUntil ?? row.createdAt), created + minimumRetentionMs);
    if (!force && clock() < retainedUntil) return Object.freeze({ artifactId: artifact, status: "retained", retainedUntil: new Date(retainedUntil).toISOString() });
    const marked = await repository.markDeleting({ tenantId: tenant, artifactId: artifact, expectedVersion: row.version });
    if (!marked) return Object.freeze({ artifactId: artifact, status: "conflict" });
    try {
      await storage.deleteObject({ key: row.objectKey });
      await repository.finalizeDelete({ tenantId: tenant, artifactId: artifact, deletedAt: new Date(clock()).toISOString() });
      return Object.freeze({ artifactId: artifact, status: "deleted" });
    } catch (error) {
      throw new RenderRetentionError("Artifact deletion is pending reconciliation.", "DELETE_PENDING", { cause: error });
    }
  }
  async function run({ tenantId, before = new Date(clock()).toISOString() } = {}) {
    const tenant = validId(tenantId, "Tenant id");
    const cutoff = new Date(before);
    if (!Number.isFinite(cutoff.getTime())) throw new TypeError("Retention cutoff is invalid.");
    const rows = await repository.listExpiredArtifacts({ tenantId: tenant, before: cutoff.toISOString(), limit: batchLimit });
    if (!Array.isArray(rows) || rows.length > batchLimit) throw new RenderRetentionError("Repository returned an invalid retention batch.");
    const results = [];
    for (const row of rows) {
      if (row.tenantId !== tenant || row.legalHold === true) {
        results.push(Object.freeze({ artifactId: row.id, status: row.legalHold ? "held" : "skipped" }));
        continue;
      }
      try { results.push(await deleteOne({ tenantId: tenant, artifactId: row.id })); }
      catch (error) { results.push(Object.freeze({ artifactId: row.id, status: "retry", code: error.code ?? "DELETE_PENDING" })); }
    }
    return Object.freeze({
      tenantId: tenant, cutoff: cutoff.toISOString(),
      deleted: results.filter(item => item.status === "deleted").length,
      held: results.filter(item => item.status === "held").length,
      retained: results.filter(item => item.status === "retained").length,
      retries: results.filter(item => item.status === "retry").length,
      results: Object.freeze(results)
    });
  }
  return Object.freeze({ deleteOne, run });
}
