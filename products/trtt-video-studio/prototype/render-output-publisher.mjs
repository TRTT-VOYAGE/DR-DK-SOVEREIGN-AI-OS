/**
 * Validates and publishes render output from an isolated staging prefix.
 *
 * The processor cannot choose a tenant or project path. The publication
 * service derives the final immutable key from the verified job context,
 * verifies stored bytes with the storage adapter, and commits the manifest
 * through a compare-and-set repository transition.
 */
import { createRenderProvenanceManifest } from "./render-provenance-manifest.mjs";
const HASH = /^[a-f0-9]{64}$/;
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
export class RenderPublicationError extends Error {
  constructor(message, code = "RENDER_PUBLICATION_ERROR", options = {}) {
    super(message, options); this.name = "RenderPublicationError"; this.code = code;
  }
}
function id(value, label) { if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid."); return value; }
function key(value, label) {
  if (typeof value !== "string" || !value || value.length > 512 || value.startsWith("/") || value.includes("\\") ||
      value.split("/").some(part => !part || part === "." || part === "..")) throw new TypeError(label + " is unsafe.");
  return value;
}
function digest(value) { if (typeof value !== "string" || !HASH.test(value)) throw new TypeError("SHA-256 checksum is invalid."); return value; }
function requireMethods(value, names, label) { if (!value || names.some(name => typeof value[name] !== "function")) throw new TypeError(label + " adapter is incomplete."); }
export function createRenderOutputPublisher({ storage, repository, clock = () => Date.now(), onEvent = () => {} } = {}) {
  requireMethods(storage, ["inspectObject", "copyObject", "deleteObject"], "Private render storage");
  requireMethods(repository, ["getPublication", "reservePublication", "finalizePublication", "failPublication"], "Publication repository");
  if (typeof clock !== "function" || typeof onEvent !== "function") throw new TypeError("clock and onEvent must be functions.");
  function emit(type, fields = {}) { try { onEvent(Object.freeze({ type, occurredAt: new Date(clock()).toISOString(), ...fields })); } catch { /* telemetry cannot change publication */ } }
  async function publish({ principal, job, stagingKey, expectedChecksum, expectedSize, output, sources, timelineRevision, engine, engineVersion }) {
    if (!principal || principal.verified !== true || principal.tenantId !== job?.tenantId) throw new RenderPublicationError("Verified job tenant principal required.", "UNAUTHENTICATED");
    const tenantId = id(principal.tenantId, "Tenant id");
    const projectId = id(job.projectId, "Project id");
    const jobId = id(job.id, "Render job id");
    const sourceKey = key(stagingKey, "Staging key");
    const checksum = digest(expectedChecksum);
    if (!Number.isSafeInteger(expectedSize) || expectedSize < 1 || expectedSize > 100 * 1024 ** 3) throw new RangeError("Output size is invalid.");
    const finalKey = tenantId + "/" + projectId + "/renders/" + jobId + "/" + checksum + ".media";
    const existing = await repository.getPublication({ tenantId, jobId });
    if (existing?.status === "published" && existing.checksum === checksum) return Object.freeze({ ...existing, idempotent: true });
    const reservation = await repository.reservePublication({
      tenantId, projectId, jobId, stagingKey: sourceKey,
      finalKey, checksum, expectedSize, expectedVersion: job.version
    });
    if (!reservation || typeof reservation.token !== "string" || !reservation.token) throw new RenderPublicationError("Publication reservation was rejected.", "PUBLICATION_CONFLICT");
    let copied = false;
    try {
      const inspected = await storage.inspectObject({ key: sourceKey });
      if (inspected?.size !== expectedSize || digest(inspected?.checksum) !== checksum) {
        throw new RenderPublicationError("Staging output failed server-side integrity verification.", "OUTPUT_INTEGRITY_MISMATCH");
      }
      await storage.copyObject({ sourceKey, destinationKey: finalKey, ifNoneMatch: "*" });
      copied = true;
      const finalInspection = await storage.inspectObject({ key: finalKey });
      if (finalInspection?.size !== expectedSize || digest(finalInspection?.checksum) !== checksum) {
        throw new RenderPublicationError("Published output failed post-copy integrity verification.", "PUBLISHED_OUTPUT_MISMATCH");
      }
      const manifest = createRenderProvenanceManifest({
        tenantId, projectId, renderJobId: jobId, timelineRevision,
        createdAt: new Date(clock()).toISOString(), engine, engineVersion, sources,
        output: { ...output, size: expectedSize, checksum }
      });
      const committed = await repository.finalizePublication({
        tenantId, projectId, jobId, token: reservation.token,
        finalKey, checksum, size: expectedSize, manifest
      });
      if (!committed || committed.status !== "published") throw new RenderPublicationError("Publication compare-and-set failed.", "PUBLICATION_CONFLICT");
      emit("render.output_published", { tenantId, projectId, jobId, checksum, size: expectedSize });
      return Object.freeze({ ...committed, manifest, idempotent: false });
    } catch (error) {
      if (copied) {
        try { await storage.deleteObject({ key: finalKey }); } catch { /* cleanup is reconciled asynchronously */ }
      }
      try { await repository.failPublication({ tenantId, jobId, token: reservation.token, reason: error?.code ?? "PUBLICATION_FAILED" }); } catch { /* preserve original error */ }
      emit("render.output_publish_failed", { tenantId, projectId, jobId, errorCode: error?.code ?? "PUBLICATION_FAILED" });
      throw error;
    }
  }
  return Object.freeze({ publish });
}
