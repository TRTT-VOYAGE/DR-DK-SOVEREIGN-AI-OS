/**
 * Canonical, content-addressed render provenance manifests.
 *
 * Manifests contain stable identifiers and media facts only. Secrets, signed
 * URLs, access tokens, raw prompts and user-supplied free-form metadata are
 * rejected. Optional signing is delegated to an injected KMS/HSM adapter.
 */
import { createHash } from "node:crypto";

const SHA256 = /^[a-f0-9]{64}$/;
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const CODEC = /^[A-Za-z0-9_.-]{1,64}$/;
const MAX_SOURCES = 1000;
const MAX_BYTES = 100 * 1024 ** 3;

export class RenderManifestError extends Error {
  constructor(message, code = "RENDER_MANIFEST_INVALID") {
    super(message);
    this.name = "RenderManifestError";
    this.code = code;
  }
}
function required(value, label, max = 256) {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new TypeError(label + " is invalid.");
  return value.trim();
}
function identifier(value, label) { const result = required(value, label, 128); if (!ID.test(result)) throw new TypeError(label + " is invalid."); return result; }
function digest(value, label) {
  const result = required(value, label, 64).toLowerCase();
  if (!SHA256.test(result)) throw new TypeError(label + " must be SHA-256 hex.");
  return result;
}
function safeInteger(value, label, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(label + " is outside the permitted range.");
  return value;
}
function safeTimestamp(value, label) {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) throw new TypeError(label + " must be an ISO timestamp.");
  return new Date(time).toISOString();
}
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  }
  return value;
}
export function canonicalJson(value) {
  return JSON.stringify(stable(value));
}
function hash(value) {
  return createHash("sha256").update(canonicalJson(value), "utf8").digest("hex");
}
function normalizeSource(source) {
  const size = safeInteger(source?.size, "Source size", 1, MAX_BYTES);
  return Object.freeze({
    assetId: identifier(source?.assetId, "Source asset id"),
    checksum: digest(source?.checksum, "Source checksum"),
    size,
    contentType: required(source?.contentType, "Source content type", 160).toLowerCase()
  });
}
function normalizeOutput(output) {
  const size = safeInteger(output?.size, "Output size", 1, MAX_BYTES);
  const width = safeInteger(output?.width, "Output width", 16, 16384);
  const height = safeInteger(output?.height, "Output height", 16, 16384);
  const frameRate = Number(output?.frameRate);
  if (!Number.isFinite(frameRate) || frameRate <= 0 || frameRate > 240) throw new RangeError("Output frame rate is invalid.");
  const duration = Number(output?.durationSeconds);
  if (!Number.isFinite(duration) || duration <= 0 || duration > 24 * 60 * 60) throw new RangeError("Output duration is invalid.");
  const videoCodec = required(output?.videoCodec, "Video codec", 64);
  if (!CODEC.test(videoCodec)) throw new TypeError("Video codec is invalid.");
  const audioCodec = output.audioCodec == null ? null : required(output.audioCodec, "Audio codec", 64);
  if (audioCodec && !CODEC.test(audioCodec)) throw new TypeError("Audio codec is invalid.");
  return Object.freeze({
    checksum: digest(output?.checksum, "Output checksum"),
    size, contentType: required(output?.contentType, "Output content type", 160).toLowerCase(),
    width, height, frameRate, durationSeconds: duration, videoCodec, audioCodec
  });
}
export function createRenderProvenanceManifest(input) {
  const tenantId = identifier(input?.tenantId, "Tenant id");
  const projectId = identifier(input?.projectId, "Project id");
  const renderJobId = identifier(input?.renderJobId, "Render job id");
  const timelineRevision = safeInteger(input?.timelineRevision, "Timeline revision", 1, Number.MAX_SAFE_INTEGER);
  const createdAt = safeTimestamp(input?.createdAt, "Manifest creation time");
  const engine = required(input?.engine, "Render engine", 128);
  const engineVersion = required(input?.engineVersion, "Render engine version", 64);
  const sources = input?.sources;
  if (!Array.isArray(sources) || sources.length < 1 || sources.length > MAX_SOURCES) throw new RangeError("A bounded source asset list is required.");
  const normalizedSources = sources.map(normalizeSource).sort((a, b) => a.assetId.localeCompare(b.assetId));
  if (new Set(normalizedSources.map(source => source.assetId)).size !== normalizedSources.length) throw new RenderManifestError("Duplicate source asset ids are not allowed.", "DUPLICATE_SOURCE");
  const output = normalizeOutput(input?.output);
  const manifest = {
    schema: "trtt.video.render-provenance.v1",
    tenantId, projectId, renderJobId, timelineRevision, createdAt,
    engine, engineVersion, sources: normalizedSources, output
  };
  const manifestHash = hash(manifest);
  return Object.freeze({ ...manifest, sources: Object.freeze(normalizedSources), output, manifestHash });
}
export function verifyRenderProvenanceManifest(manifest, { signatureVerifier } = {}) {
  if (!manifest || typeof manifest !== "object" || manifest.schema !== "trtt.video.render-provenance.v1") {
    throw new RenderManifestError("Unknown render provenance schema.", "UNKNOWN_SCHEMA");
  }
  const { manifestHash, signature, ...payload } = manifest;
  const rebuilt = createRenderProvenanceManifest(payload);
  if (rebuilt.manifestHash !== manifestHash) throw new RenderManifestError("Render provenance digest mismatch.", "MANIFEST_HASH_MISMATCH");
  if (signature !== undefined) {
    if (!signatureVerifier || typeof signatureVerifier.verify !== "function") {
      throw new RenderManifestError("A signature verifier is required for signed manifests.", "SIGNATURE_VERIFIER_REQUIRED");
    }
    const verified = signatureVerifier.verify({
      digest: manifestHash, signature, keyId: manifest.keyId ?? null,
      algorithm: manifest.signatureAlgorithm ?? null
    });
    if (verified !== true) throw new RenderManifestError("Render provenance signature is invalid.", "INVALID_SIGNATURE");
  }
  return Object.freeze({ valid: true, manifestHash, signed: signature !== undefined });
}
export async function signRenderProvenanceManifest(manifest, signer) {
  if (!signer || typeof signer.sign !== "function") throw new TypeError("A KMS/HSM-backed signer adapter is required.");
  const checked = verifyRenderProvenanceManifest(manifest);
  const result = await signer.sign({ digest: checked.manifestHash, purpose: "video-studio-render-provenance" });
  if (!result || typeof result.signature !== "string" || !result.signature || typeof result.keyId !== "string" || !result.keyId) {
    throw new RenderManifestError("Signer returned an invalid signature envelope.", "INVALID_SIGNATURE_ENVELOPE");
  }
  return Object.freeze({
    ...manifest,
    signature: result.signature,
    keyId: required(result.keyId, "Signing key id", 128),
    signatureAlgorithm: required(result.algorithm ?? "KMS_MANAGED", "Signature algorithm", 64)
  });
}
