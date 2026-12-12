/**
 * Tenant-scoped multipart media-ingest orchestration.
 *
 * The storage adapter is deliberately provider-neutral. It must create private
 * multipart uploads, sign bounded part URLs, complete/abort uploads, inspect
 * stored objects, delete objects and issue short-lived private download URLs.
 * This module never accepts a tenant id from an untrusted browser field.
 */
import { authorizeTenantAction } from "./tenant-security.mjs";

export const MEDIA_INGEST_LIMITS = Object.freeze({
  fileName: 180,
  contentType: 160,
  checksum: 64,
  objectBytes: 2 * 1024 * 1024 * 1024,
  partBytesMin: 5 * 1024 * 1024,
  partBytesMax: 64 * 1024 * 1024,
  maxParts: 10000,
  uploadTtlMs: 60 * 60 * 1000,
  partUrlTtlSeconds: 300,
  downloadUrlTtlSeconds: 300,
  pageSize: 100
});

const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const ALLOWED_TYPES = new Set([
  "video/mp4", "video/webm", "video/quicktime",
  "audio/mpeg", "audio/mp4", "audio/wav", "audio/webm", "audio/aac",
  "image/jpeg", "image/png", "image/webp",
  "text/vtt", "application/x-subrip"
]);
const UPLOAD_STATES = new Set(["initiated", "completing", "completed", "aborted", "failed", "expired"]);

export class MediaIngestError extends Error {
  constructor(message, code = "MEDIA_INGEST_ERROR", options = {}) {
    super(message, options);
    this.name = "MediaIngestError";
    this.code = code;
  }
}

function requiredString(value, label, max) {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new TypeError(label + " is invalid.");
  }
  return value.trim();
}

function validId(value, label) {
  const result = requiredString(value, label, 128);
  if (!ID.test(result)) throw new TypeError(label + " is invalid.");
  return result;
}

function safeFileName(value) {
  const result = requiredString(value, "File name", MEDIA_INGEST_LIMITS.fileName);
  if (/[\\/\u0000-\u001f\u007f]/.test(result) || result === "." || result === "..") {
    throw new TypeError("File name must be a plain basename without control characters.");
  }
  return result;
}

function validMime(value) {
  const result = requiredString(value, "Content type", MEDIA_INGEST_LIMITS.contentType).toLowerCase();
  if (!ALLOWED_TYPES.has(result)) throw new TypeError("Unsupported media content type.");
  return result;
}

function validChecksum(value) {
  const result = requiredString(value, "SHA-256 checksum", 80).toLowerCase().replace(/^sha256:/, "");
  if (!SHA256.test(result)) throw new TypeError("A hexadecimal SHA-256 checksum is required.");
  return result;
}

function validSize(value) {
  if (!Number.isSafeInteger(value) || value < 1 || value > MEDIA_INGEST_LIMITS.objectBytes) {
    throw new RangeError("Media size is outside the permitted range.");
  }
  return value;
}

function validPartSize(value) {
  if (!Number.isSafeInteger(value) || value < MEDIA_INGEST_LIMITS.partBytesMin ||
      value > MEDIA_INGEST_LIMITS.partBytesMax) {
    throw new RangeError("Multipart part size is outside the permitted range.");
  }
  return value;
}

function validUrl(value, label) {
  let parsed;
  try { parsed = new URL(value); } catch { throw new MediaIngestError(label + " is invalid.", "INVALID_PROVIDER_URL"); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    throw new MediaIngestError(label + " must be a credential-free HTTPS URL.", "INSECURE_PROVIDER_URL");
  }
  return parsed.toString();
}

function validateParts(parts, expectedCount) {
  if (!Array.isArray(parts) || parts.length !== expectedCount) {
    throw new TypeError("Every expected multipart part must be supplied exactly once.");
  }
  const normalized = parts.map(part => {
    if (!part || !Number.isSafeInteger(part.partNumber) || part.partNumber < 1 ||
        part.partNumber > MEDIA_INGEST_LIMITS.maxParts) {
      throw new TypeError("Multipart part number is invalid.");
    }
    const etag = requiredString(part.etag, "Part ETag", 256);
    if (/[\r\n\u0000]/.test(etag)) throw new TypeError("Part ETag contains invalid characters.");
    return Object.freeze({ partNumber: part.partNumber, etag });
  }).sort((a, b) => a.partNumber - b.partNumber);
  for (let index = 0; index < normalized.length; index++) {
    if (normalized[index].partNumber !== index + 1) {
      throw new TypeError("Multipart part numbers must be contiguous from one.");
    }
  }
  return Object.freeze(normalized);
}

function requireRepository(repository) {
  const methods = ["createUpload", "getUpload", "finalizeUpload", "markUploadState",
    "listAssets", "getAsset", "markAssetDeleting", "finishAssetDelete"];
  if (!repository || methods.some(name => typeof repository[name] !== "function")) {
    throw new TypeError("A complete media-ingest repository is required.");
  }
}

function requireStorage(storage) {
  const methods = ["createMultipartUpload", "createPartUrl", "completeMultipartUpload",
    "abortMultipartUpload", "headObject", "deleteObject", "createDownloadUrl"];
  if (!storage || methods.some(name => typeof storage[name] !== "function")) {
    throw new TypeError("A complete private object-storage adapter is required.");
  }
}

function requireQuota(quota) {
  if (!quota || ["reserve", "commit", "release"].some(name => typeof quota[name] !== "function")) {
    throw new TypeError("A tenant media-quota adapter is required.");
  }
}

function requirePrincipal(principal) {
  if (!principal || principal.verified !== true ||
      typeof principal.subject !== "string" || typeof principal.tenantId !== "string") {
    throw new MediaIngestError("Verified tenant principal required.", "UNAUTHENTICATED");
  }
  return principal;
}

function authorize(principal, projectId, action) {
  const current = requirePrincipal(principal);
  return authorizeTenantAction({
    principal: current,
    resource: { tenantId: current.tenantId, id: projectId },
    action
  });
}

function uploadSnapshot(row) {
  if (!row) return null;
  if (!UPLOAD_STATES.has(row.status)) throw new MediaIngestError("Stored upload state is invalid.", "CORRUPT_UPLOAD_STATE");
  return Object.freeze({
    id: row.id,
    tenantId: row.tenantId,
    projectId: row.projectId,
    subject: row.subject,
    objectKey: row.objectKey,
    fileName: row.fileName,
    contentType: row.contentType,
    expectedBytes: row.expectedBytes,
    checksum: row.checksum,
    partSize: row.partSize,
    expectedParts: row.expectedParts,
    status: row.status,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
    completedAt: row.completedAt ?? null
  });
}

function assetSnapshot(row) {
  if (!row) return null;
  return Object.freeze({
    id: row.id,
    tenantId: row.tenantId,
    projectId: row.projectId,
    subject: row.subject,
    objectKey: row.objectKey,
    fileName: row.fileName,
    contentType: row.contentType,
    size: row.size,
    checksum: row.checksum,
    status: row.status,
    createdAt: row.createdAt,
    deletedAt: row.deletedAt ?? null
  });
}

export function createMediaIngestService({
  repository,
  storage,
  quota,
  securityPipeline,
  idFactory,
  clock = () => Date.now(),
  partSize = 8 * 1024 * 1024,
  uploadTtlMs = MEDIA_INGEST_LIMITS.uploadTtlMs
} = {}) {
  requireRepository(repository);
  requireStorage(storage);
  requireQuota(quota);
  if (securityPipeline && typeof securityPipeline.inspect !== "function") throw new TypeError("Media security pipeline must implement inspect().");
  if (typeof idFactory !== "function") throw new TypeError("A cryptographically strong idFactory is required.");
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  validPartSize(partSize);
  if (!Number.isSafeInteger(uploadTtlMs) || uploadTtlMs < 60_000 || uploadTtlMs > 24 * 60 * 60 * 1000) {
    throw new RangeError("Upload TTL must be between one minute and 24 hours.");
  }

  const now = () => new Date(clock()).toISOString();
  const makeId = () => validId(idFactory(), "Generated media id");

  async function beginUpload({ principal, projectId, fileName, contentType, size, checksum }) {
    const current = requirePrincipal(principal);
    const project = validId(projectId, "Project id");
    authorize(current, project, "media:write");
    const name = safeFileName(fileName);
    const mime = validMime(contentType);
    const bytes = validSize(size);
    const digest = validChecksum(checksum);
    const count = Math.ceil(bytes / partSize);
    if (count > MEDIA_INGEST_LIMITS.maxParts) throw new RangeError("Media requires too many multipart parts.");

    const id = makeId();
    const objectKey = current.tenantId + "/" + project + "/media/" + id;
    const expiresAt = new Date(clock() + uploadTtlMs).toISOString();
    await quota.reserve({ tenantId: current.tenantId, projectId: project, reservationId: id, bytes });
    let provider;
    try {
      provider = await storage.createMultipartUpload({
        key: objectKey,
        contentType: mime,
        metadata: { tenantId: current.tenantId, projectId: project, assetId: id }
      });
      if (!provider || typeof provider.uploadId !== "string" || !provider.uploadId.trim()) {
        throw new MediaIngestError("Storage provider did not return an upload id.", "INVALID_PROVIDER_RESPONSE");
      }
      const row = {
        id, tenantId: current.tenantId, projectId: project, subject: current.subject,
        objectKey, providerUploadId: provider.uploadId, fileName: name,
        contentType: mime, expectedBytes: bytes, checksum: digest, partSize,
        expectedParts: count, status: "initiated", expiresAt, createdAt: now(), completedAt: null
      };
      await repository.createUpload(row);
      return uploadSnapshot(row);
    } catch (error) {
      if (provider?.uploadId) {
        try { await storage.abortMultipartUpload({ key: objectKey, uploadId: provider.uploadId }); } catch { /* compensation is best effort */ }
      }
      try { await quota.release({ tenantId: current.tenantId, reservationId: id, bytes }); } catch { /* preserve original failure */ }
      throw error;
    }
  }

  async function createPartUrls({ principal, uploadId, partNumbers }) {
    const current = requirePrincipal(principal);
    const id = validId(uploadId, "Upload id");
    const row = await repository.getUpload({ tenantId: current.tenantId, id });
    if (!row) throw new MediaIngestError("Upload was not found.", "UPLOAD_NOT_FOUND");
    authorize(current, row.projectId, "media:write");
    if (row.subject !== current.subject && !["owner", "admin"].includes(current.role)) {
      throw new MediaIngestError("Only the uploader or tenant administrators may sign upload parts.", "UPLOAD_OWNER_REQUIRED");
    }
    if (row.status !== "initiated" || Date.parse(row.expiresAt) <= clock()) {
      throw new MediaIngestError("Upload is not active.", "UPLOAD_NOT_ACTIVE");
    }
    if (!Array.isArray(partNumbers) || partNumbers.length < 1 || partNumbers.length > MEDIA_INGEST_LIMITS.maxParts) {
      throw new TypeError("A bounded list of part numbers is required.");
    }
    const unique = new Set();
    for (const number of partNumbers) {
      if (unique.has(number)) throw new TypeError("Part numbers must be unique.");
      if (!Number.isSafeInteger(number) || number < 1 || number > row.expectedParts) {
        throw new TypeError("Part numbers must be within the expected range.");
      }
      unique.add(number);
    }
    const urls = await Promise.all([...unique].map(async partNumber => {
      const url = await storage.createPartUrl({
        key: row.objectKey,
        uploadId: row.providerUploadId,
        partNumber,
        expiresInSeconds: MEDIA_INGEST_LIMITS.partUrlTtlSeconds
      });
      return Object.freeze({ partNumber, url: validUrl(url, "Part upload URL") });
    }));
    return Object.freeze(urls.sort((a, b) => a.partNumber - b.partNumber));
  }

  async function completeUpload({ principal, uploadId, parts }) {
    const current = requirePrincipal(principal);
    const id = validId(uploadId, "Upload id");
    const row = await repository.getUpload({ tenantId: current.tenantId, id });
    if (!row) throw new MediaIngestError("Upload was not found.", "UPLOAD_NOT_FOUND");
    authorize(current, row.projectId, "media:write");
    if (row.subject !== current.subject && !["owner", "admin"].includes(current.role)) {
      throw new MediaIngestError("Only the uploader or tenant administrators may complete this upload.", "UPLOAD_OWNER_REQUIRED");
    }
    if (row.status !== "initiated") {
      if (row.status === "completed") {
        const existing = await repository.getAsset({ tenantId: current.tenantId, id: row.id });
        if (existing) return assetSnapshot(existing);
      }
      throw new MediaIngestError("Upload cannot be completed from its current state.", "UPLOAD_NOT_ACTIVE");
    }
    if (Date.parse(row.expiresAt) <= clock()) {
      await repository.markUploadState({ tenantId: current.tenantId, id, status: "expired" });
      try { await storage.abortMultipartUpload({ key: row.objectKey, uploadId: row.providerUploadId }); } catch { /* expiry remains authoritative */ }
      await quota.release({ tenantId: current.tenantId, reservationId: id, bytes: row.expectedBytes });
      throw new MediaIngestError("Upload session expired.", "UPLOAD_EXPIRED");
    }

    const normalizedParts = validateParts(parts, row.expectedParts);
    await repository.markUploadState({ tenantId: current.tenantId, id, status: "completing" });
    let completed = false;
    try {
      const result = await storage.completeMultipartUpload({
        key: row.objectKey, uploadId: row.providerUploadId, parts: normalizedParts
      });
      completed = true;
      const head = await storage.headObject({ key: row.objectKey });
      const storedSize = head?.size ?? result?.size;
      const storedChecksum = String(head?.checksum ?? result?.checksum ?? "").toLowerCase().replace(/^sha256:/, "");
      if (storedSize !== row.expectedBytes || storedChecksum !== row.checksum) {
        throw new MediaIngestError("Stored media does not match the declared size and SHA-256 checksum.", "MEDIA_INTEGRITY_MISMATCH");
      }
      if (securityPipeline) {
        const inspection = await securityPipeline.inspect({
          objectKey: row.objectKey, tenantId: row.tenantId, projectId: row.projectId,
          contentType: row.contentType, size: row.expectedBytes, checksum: row.checksum, head
        });
        if (!inspection || inspection.accepted !== true || inspection.status !== "clean") {
          throw new MediaIngestError("Media did not pass the required security inspection.", "MEDIA_SECURITY_REVIEW_REQUIRED");
        }
      }
      const asset = {
        id: row.id, tenantId: row.tenantId, projectId: row.projectId, subject: row.subject,
        objectKey: row.objectKey, fileName: row.fileName, contentType: row.contentType,
        size: row.expectedBytes, checksum: row.checksum, status: "active",
        createdAt: now(), deletedAt: null
      };
      await quota.commit({ tenantId: current.tenantId, reservationId: id, bytes: row.expectedBytes });
      await repository.finalizeUpload({ tenantId: current.tenantId, uploadId: id, asset });
      return assetSnapshot(asset);
    } catch (error) {
      if (completed) {
        try { await storage.deleteObject({ key: row.objectKey }); } catch { /* orphan cleanup is retried by operations */ }
      } else {
        try { await storage.abortMultipartUpload({ key: row.objectKey, uploadId: row.providerUploadId }); } catch { /* best effort */ }
      }
      try { await repository.markUploadState({ tenantId: current.tenantId, id, status: "failed" }); } catch { /* preserve primary error */ }
      try { await quota.release({ tenantId: current.tenantId, reservationId: id, bytes: row.expectedBytes }); } catch { /* preserve primary error */ }
      throw error;
    }
  }

  async function abortUpload({ principal, uploadId }) {
    const current = requirePrincipal(principal);
    const id = validId(uploadId, "Upload id");
    const row = await repository.getUpload({ tenantId: current.tenantId, id });
    if (!row) return false;
    authorize(current, row.projectId, "media:write");
    if (row.subject !== current.subject && !["owner", "admin"].includes(current.role)) {
      throw new MediaIngestError("Only the uploader or tenant administrators may abort this upload.", "UPLOAD_OWNER_REQUIRED");
    }
    if (row.status === "completed" || row.status === "aborted") return false;
    try {
      await storage.abortMultipartUpload({ key: row.objectKey, uploadId: row.providerUploadId });
    } finally {
      await repository.markUploadState({ tenantId: current.tenantId, id, status: "aborted" });
      await quota.release({ tenantId: current.tenantId, reservationId: id, bytes: row.expectedBytes });
    }
    return true;
  }

  async function listAssets({ principal, projectId, limit = 50, before } = {}) {
    const current = requirePrincipal(principal);
    const project = validId(projectId, "Project id");
    authorize(current, project, "media:read");
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > MEDIA_INGEST_LIMITS.pageSize) {
      throw new RangeError("Asset page size is outside the permitted range.");
    }
    const cursor = before === undefined ? undefined : requiredString(before, "Asset cursor", 256);
    const rows = await repository.listAssets({
      tenantId: current.tenantId, projectId: project, limit, before: cursor
    });
    return Object.freeze(rows.map(assetSnapshot));
  }

  async function createDownloadUrl({ principal, assetId, expiresInSeconds = MEDIA_INGEST_LIMITS.downloadUrlTtlSeconds }) {
    const current = requirePrincipal(principal);
    const id = validId(assetId, "Asset id");
    const row = await repository.getAsset({ tenantId: current.tenantId, id });
    if (!row || row.status !== "active") throw new MediaIngestError("Active media asset was not found.", "ASSET_NOT_FOUND");
    authorize(current, row.projectId, "media:read");
    if (!Number.isSafeInteger(expiresInSeconds) || expiresInSeconds < 30 || expiresInSeconds > 900) {
      throw new RangeError("Download URL lifetime must be between 30 and 900 seconds.");
    }
    const url = await storage.createDownloadUrl({ key: row.objectKey, expiresInSeconds });
    return validUrl(url, "Private media download URL");
  }

  async function deleteAsset({ principal, assetId }) {
    const current = requirePrincipal(principal);
    const id = validId(assetId, "Asset id");
    const row = await repository.getAsset({ tenantId: current.tenantId, id });
    if (!row || row.status === "deleted") return false;
    authorize(current, row.projectId, "media:delete");
    const deleting = await repository.markAssetDeleting({ tenantId: current.tenantId, id });
    if (!deleting) return false;
    try {
      await storage.deleteObject({ key: row.objectKey });
      await quota.release({ tenantId: current.tenantId, reservationId: id, bytes: row.size });
      await repository.finishAssetDelete({ tenantId: current.tenantId, id, deletedAt: now() });
      return true;
    } catch (error) {
      throw new MediaIngestError("Media deletion is pending retry; the asset remains unavailable.", "ASSET_DELETE_PENDING", { cause: error });
    }
  }

  return Object.freeze({
    beginUpload,
    createPartUrls,
    completeUpload,
    abortUpload,
    listAssets,
    createDownloadUrl,
    deleteAsset
  });
}
