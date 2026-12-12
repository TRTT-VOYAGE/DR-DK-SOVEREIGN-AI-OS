import test from "node:test";
import assert from "node:assert/strict";
import { validateProjectExportManifest } from "../prototype/project-export-validator.mjs";
const base = {
  schema: "trtt.video.project-export.v1", tenantId: "tenant-1",
  projectId: "project-1", revision: 3, createdAt: "2026-12-04T10:00:00Z",
  files: [
    { path: "project/timeline.json", size: 100, checksum: "a".repeat(64), contentType: "application/json" },
    { path: "media/clip.mp4", size: 1000, checksum: "b".repeat(64), contentType: "video/mp4" }
  ]
};
test("validates and sorts a portable project export manifest", () => {
  const result = validateProjectExportManifest(base);
  assert.equal(result.fileCount, 2);
  assert.equal(result.totalBytes, 1100);
  assert.deepEqual(result.files.map(file => file.path), ["media/clip.mp4", "project/timeline.json"]);
});
test("rejects unknown schemas and invalid project identity", () => {
  assert.throws(() => validateProjectExportManifest({ ...base, schema: "unknown" }));
  assert.throws(() => validateProjectExportManifest({ ...base, tenantId: "../other" }));
  assert.throws(() => validateProjectExportManifest({ ...base, revision: 0 }));
});
test("rejects absolute paths, traversal, backslashes, drive paths and URLs", () => {
  for (const path of ["/etc/passwd", "../secret", "media/../../secret", "C:\\secret.mp4", "https://evil.test/file", "media//clip.mp4", "media/./clip.mp4", "media/../clip.mp4"]) {
    assert.throws(() => validateProjectExportManifest({ ...base, files: [{ ...base.files[0], path }] }));
  }
});
test("rejects duplicate paths and reserved OS metadata paths", () => {
  assert.throws(() => validateProjectExportManifest({ ...base, files: [base.files[0], base.files[0]] }), error => error.code === "DUPLICATE_EXPORT_PATH");
  for (const path of ["__MACOSX/._clip", "media/.DS_Store", "Thumbs.db"]) {
    assert.throws(() => validateProjectExportManifest({ ...base, files: [{ ...base.files[0], path }] }));
  }
});
test("enforces file count, file size and total export size", () => {
  assert.throws(() => validateProjectExportManifest({ ...base, files: [] }));
  assert.throws(() => validateProjectExportManifest({ ...base, files: [{ ...base.files[0], size: 0 }] }));
  assert.throws(() => validateProjectExportManifest(base, { maxTotalBytes: 1050 }), error => error.code === "EXPORT_SIZE_EXCEEDED");
});
test("validates SHA-256 checksums and MIME types", () => {
  assert.throws(() => validateProjectExportManifest({ ...base, files: [{ ...base.files[0], checksum: "bad" }] }));
  assert.throws(() => validateProjectExportManifest({ ...base, files: [{ ...base.files[0], contentType: "bad" }] }));
  assert.throws(() => validateProjectExportManifest(base, { allowedMimeTypes: ["video/mp4"] }), error => error.code === "EXPORT_MIME_REJECTED");
});
test("normalizes timestamp and does not mutate input manifest", () => {
  const before = structuredClone(base);
  const result = validateProjectExportManifest(base);
  assert.equal(result.createdAt, "2026-12-04T10:00:00.000Z");
  assert.deepEqual(base, before);
});
