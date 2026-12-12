/**
 * Immutable render-input snapshot builder.
 *
 * Captures a revisioned timeline and server-verified asset checksums before
 * enqueue. It rejects executable values, prototype-pollution keys, remote
 * media URLs and unbounded structures. The digest is deterministic.
 */
import { createHash } from "node:crypto";
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_DEPTH = 32;
const MAX_NODES = 50000;
const MAX_ARRAY = 10000;
const FORBIDDEN_KEYS = new Set(["__proto__", "prototype", "constructor"]);
const URL_PATTERN = /^https?:\/\//i;
export class RenderInputSnapshotError extends Error {
  constructor(message, code = "RENDER_INPUT_INVALID") { super(message); this.name = "RenderInputSnapshotError"; this.code = code; }
}
function required(value, label, max = 128) {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new TypeError(label + " is invalid.");
  return value.trim();
}
function safeTime(value) {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) throw new TypeError("Snapshot timestamp is invalid.");
  return new Date(time).toISOString();
}
function checksum(value) {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/i.test(value)) throw new TypeError("Asset checksum must be SHA-256 hex.");
  return value.toLowerCase();
}
function normalizeJson(value, state, depth = 0) {
  state.nodes += 1;
  if (state.nodes > MAX_NODES) throw new RenderInputSnapshotError("Timeline contains too many values.", "TIMELINE_TOO_COMPLEX");
  if (depth > MAX_DEPTH) throw new RenderInputSnapshotError("Timeline nesting exceeds policy.", "TIMELINE_TOO_DEEP");
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value.length > 10000) throw new RenderInputSnapshotError("Timeline string exceeds policy.", "TIMELINE_VALUE_TOO_LARGE");
    if (URL_PATTERN.test(value)) throw new RenderInputSnapshotError("Remote media URLs are not permitted in timeline snapshots.", "REMOTE_MEDIA_URL_REJECTED");
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new RenderInputSnapshotError("Timeline contains a non-finite number.", "INVALID_TIMELINE_NUMBER");
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length > MAX_ARRAY) throw new RenderInputSnapshotError("Timeline array exceeds policy.", "TIMELINE_ARRAY_TOO_LARGE");
    return value.map(item => normalizeJson(item, state, depth + 1));
  }
  if (!value || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) {
    throw new RenderInputSnapshotError("Timeline must contain plain JSON values.", "NON_JSON_TIMELINE_VALUE");
  }
  const output = {};
  const entries = Object.entries(value);
  if (entries.length > 500) throw new RenderInputSnapshotError("Timeline object contains too many fields.", "TIMELINE_OBJECT_TOO_LARGE");
  for (const [key, item] of entries.sort(([a], [b]) => a.localeCompare(b))) {
    if (FORBIDDEN_KEYS.has(key)) throw new RenderInputSnapshotError("Prototype-pollution key rejected.", "UNSAFE_TIMELINE_KEY");
    if (/^(authorization|cookie|password|secret|token|signedUrl|downloadUrl)$/i.test(key)) {
      throw new RenderInputSnapshotError("Credential-bearing timeline field rejected.", "SENSITIVE_TIMELINE_FIELD");
    }
    output[key] = normalizeJson(item, state, depth + 1);
  }
  return output;
}
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  return value;
}
function hash(value) { return createHash("sha256").update(JSON.stringify(stable(value))).digest("hex"); }
function normalizeSources(sources) {
  if (!Array.isArray(sources) || sources.length > 1000) throw new RangeError("A bounded source asset list is required.");
  const normalized = sources.map(source => Object.freeze({
    assetId: required(source?.assetId, "Asset id"),
    checksum: checksum(source?.checksum),
    size: Number.isSafeInteger(source?.size) && source.size > 0 ? source.size : (() => { throw new TypeError("Asset size is invalid."); })(),
    contentType: required(source?.contentType, "Asset content type", 160).toLowerCase()
  })).sort((a, b) => a.assetId.localeCompare(b.assetId));
  if (new Set(normalized.map(item => item.assetId)).size !== normalized.length) throw new RenderInputSnapshotError("Duplicate source asset references are not allowed.", "DUPLICATE_ASSET");
  return normalized;
}
export function createRenderInputSnapshot({ tenantId, projectId, revision, timeline, sources, createdAt }) {
  const tenant = required(tenantId, "Tenant id");
  const project = required(projectId, "Project id");
  if (!Number.isSafeInteger(revision) || revision < 1) throw new RangeError("Timeline revision must be a positive safe integer.");
  const normalizedTimeline = normalizeJson(timeline, { nodes: 0 });
  if (!normalizedTimeline || Array.isArray(normalizedTimeline) || typeof normalizedTimeline !== "object") {
    throw new TypeError("Timeline root must be a JSON object.");
  }
  const normalizedSources = normalizeSources(sources);
  const snapshot = {
    schema: "trtt.video.render-input.v1", tenantId: tenant, projectId: project,
    revision, createdAt: safeTime(createdAt), timeline: normalizedTimeline,
    sources: normalizedSources
  };
  const encoded = JSON.stringify(stable(snapshot));
  if (Buffer.byteLength(encoded, "utf8") > MAX_BYTES) throw new RenderInputSnapshotError("Render input snapshot exceeds two megabytes.", "SNAPSHOT_TOO_LARGE");
  return Object.freeze({ ...snapshot, sources: Object.freeze(normalizedSources), timeline: Object.freeze(normalizedTimeline), sha256: createHash("sha256").update(encoded).digest("hex") });
}
export function verifyRenderInputSnapshot(snapshot) {
  if (!snapshot || snapshot.schema !== "trtt.video.render-input.v1") throw new RenderInputSnapshotError("Unknown render input snapshot schema.", "UNKNOWN_SCHEMA");
  const { sha256, ...input } = snapshot;
  const rebuilt = createRenderInputSnapshot(input);
  if (rebuilt.sha256 !== sha256) throw new RenderInputSnapshotError("Render input snapshot digest mismatch.", "SNAPSHOT_HASH_MISMATCH");
  return Object.freeze({ valid: true, sha256 });
}
