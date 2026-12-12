/**
 * Validates portable Video Studio project-export manifests before import.
 *
 * The validator accepts metadata only; archive extraction must separately
 * enforce filesystem no-follow semantics and write into a fresh sandbox.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const HASH = /^[a-f0-9]{64}$/;
const MAX_FILES = 10000;
const MAX_TOTAL_BYTES = 100 * 1024 ** 3;
const FORBIDDEN = new Set(["__MACOSX", ".DS_Store", "Thumbs.db"]);
export class ProjectExportValidationError extends Error {
  constructor(message, code = "PROJECT_EXPORT_INVALID") { super(message); this.name = "ProjectExportValidationError"; this.code = code; }
}
function id(value, label) { if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid."); return value; }
function path(value) {
  if (typeof value !== "string" || !value || value.length > 1024 || value.startsWith("/") || value.includes("\\") || value.includes("\u0000")) throw new TypeError("Export path is unsafe.");
  const parts = value.split("/");
  if (parts.some(part => !part || part === "." || part === ".." || FORBIDDEN.has(part))) throw new TypeError("Export path contains a forbidden segment.");
  if (/^[A-Za-z]:/.test(value) || /^https?:/i.test(value)) throw new TypeError("Export path must be relative and local.");
  return value;
}
function checksum(value) { if (typeof value !== "string" || !HASH.test(value)) throw new TypeError("Export file checksum must be SHA-256 hex."); return value; }
export function validateProjectExportManifest(manifest, { maxFiles = MAX_FILES, maxTotalBytes = MAX_TOTAL_BYTES, allowedMimeTypes } = {}) {
  if (!manifest || manifest.schema !== "trtt.video.project-export.v1") throw new ProjectExportValidationError("Unknown project export schema.", "UNKNOWN_EXPORT_SCHEMA");
  const tenantId = id(manifest.tenantId, "Tenant id");
  const projectId = id(manifest.projectId, "Project id");
  const revision = manifest.revision;
  if (!Number.isSafeInteger(revision) || revision < 1) throw new TypeError("Export revision is invalid.");
  if (!Array.isArray(manifest.files) || manifest.files.length < 1 || manifest.files.length > maxFiles) throw new RangeError("Export file count exceeds policy.");
  const paths = new Set();
  let totalBytes = 0;
  const files = manifest.files.map(file => {
    const relativePath = path(file?.path);
    if (paths.has(relativePath)) throw new ProjectExportValidationError("Duplicate export path.", "DUPLICATE_EXPORT_PATH");
    paths.add(relativePath);
    const size = file?.size;
    if (!Number.isSafeInteger(size) || size < 1 || size > maxTotalBytes) throw new RangeError("Export file size is invalid.");
    totalBytes += size;
    if (!Number.isSafeInteger(totalBytes) || totalBytes > maxTotalBytes) throw new ProjectExportValidationError("Project export exceeds the total byte budget.", "EXPORT_SIZE_EXCEEDED");
    const contentType = typeof file.contentType === "string" ? file.contentType.toLowerCase() : "";
    if (!/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/.test(contentType)) throw new TypeError("Export content type is invalid.");
    if (allowedMimeTypes && !allowedMimeTypes.includes(contentType)) throw new ProjectExportValidationError("Export content type is not permitted.", "EXPORT_MIME_REJECTED");
    return Object.freeze({ path: relativePath, size, checksum: checksum(file.checksum), contentType });
  }).sort((a, b) => a.path.localeCompare(b.path));
  return Object.freeze({
    schema: manifest.schema, tenantId, projectId, revision,
    createdAt: new Date(manifest.createdAt).toISOString(),
    totalBytes, fileCount: files.length, files: Object.freeze(files)
  });
}
