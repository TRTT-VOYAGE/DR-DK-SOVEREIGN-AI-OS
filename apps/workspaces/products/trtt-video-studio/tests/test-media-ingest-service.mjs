import test from "node:test";
import assert from "node:assert/strict";
import { createMediaIngestService, MEDIA_INGEST_LIMITS } from "../prototype/media-ingest-service.mjs";

const hash = "a".repeat(64);
const stamp = Date.parse("2026-12-03T10:00:00.000Z");
const principal = (role = "editor", subject = "user-a", tenantId = "tenant-a") => ({
  verified: true, issuer: "https://identity.example.test", subject, tenantId, role
});

function fixture(options = {}) {
  let time = stamp;
  let nextId = 0;
  const uploads = new Map();
  const assets = new Map();
  const calls = [];
  const reservations = new Map();
  const repository = {
    async createUpload(row) {
      calls.push(["createUpload", row.id]);
      if (uploads.has(row.id)) throw new Error("duplicate upload");
      uploads.set(row.id, structuredClone(row));
    },
    async getUpload({ tenantId, id }) {
      const row = uploads.get(id);
      return row?.tenantId === tenantId ? structuredClone(row) : null;
    },
    async finalizeUpload({ tenantId, uploadId, asset }) {
      const row = uploads.get(uploadId);
      if (!row || row.tenantId !== tenantId || row.status !== "completing") throw new Error("upload state conflict");
      if (assets.has(asset.id)) throw new Error("duplicate asset");
      assets.set(asset.id, structuredClone(asset));
      row.status = "completed";
      row.completedAt = asset.createdAt;
    },
    async markUploadState({ tenantId, id, status }) {
      const row = uploads.get(id);
      if (!row || row.tenantId !== tenantId) return false;
      row.status = status;
      return true;
    },
    async listAssets({ tenantId, projectId, limit }) {
      return [...assets.values()].filter(x => x.tenantId === tenantId &&
        x.projectId === projectId && x.status === "active").slice(0, limit).map(x => structuredClone(x));
    },
    async getAsset({ tenantId, id }) {
      const row = assets.get(id);
      return row?.tenantId === tenantId ? structuredClone(row) : null;
    },
    async markAssetDeleting({ tenantId, id }) {
      const row = assets.get(id);
      if (!row || row.tenantId !== tenantId || row.status !== "active") return false;
      row.status = "deleting";
      return true;
    },
    async finishAssetDelete({ tenantId, id, deletedAt }) {
      const row = assets.get(id);
      if (!row || row.tenantId !== tenantId || row.status !== "deleting") throw new Error("delete state conflict");
      row.status = "deleted";
      row.deletedAt = deletedAt;
    }
  };
  const storage = {
    async createMultipartUpload(input) {
      calls.push(["createMultipartUpload", input.key]);
      return { uploadId: "provider-upload-" + input.key.split("/").at(-1) };
    },
    async createPartUrl({ partNumber }) {
      calls.push(["createPartUrl", partNumber]);
      return "https://private-storage.example.test/part/" + partNumber;
    },
    async completeMultipartUpload({ parts }) {
      calls.push(["completeMultipartUpload", parts.length]);
      if (options.completeError) throw options.completeError;
      return { size: options.storedSize ?? 10, checksum: options.storedChecksum ?? hash };
    },
    async abortMultipartUpload(input) { calls.push(["abortMultipartUpload", input.uploadId]); },
    async headObject() {
      return { size: options.storedSize ?? 10, checksum: options.storedChecksum ?? hash };
    },
    async deleteObject(input) {
      calls.push(["deleteObject", input.key]);
      if (options.deleteError) throw options.deleteError;
    },
    async createDownloadUrl() { return "https://private-storage.example.test/download/object"; }
  };
  const quota = {
    async reserve(v) { reservations.set(v.reservationId, { ...v, state: "reserved" }); },
    async commit(v) { reservations.get(v.reservationId).state = "committed"; },
    async release(v) { if (reservations.has(v.reservationId)) reservations.get(v.reservationId).state = "released"; }
  };
  const service = createMediaIngestService({
    repository, storage, quota, idFactory: () => "asset-" + (++nextId),
    clock: () => time, partSize: MEDIA_INGEST_LIMITS.partBytesMin,
    ...options.serviceOptions
  });
  const begin = (overrides = {}) => service.beginUpload({
    principal: principal(), projectId: "project-a", fileName: "clip.mp4",
    contentType: "video/mp4", size: 10, checksum: hash, ...overrides
  });
  return { service, repository, storage, quota, uploads, assets, calls, reservations, begin,
    advance: ms => { time += ms; } };
}

function parts(count = 1) {
  return Array.from({ length: count }, (_, index) => ({ partNumber: index + 1, etag: "etag-" + (index + 1) }));
}

test("begin reserves tenant quota and creates a private upload session", async () => {
  const f = fixture();
  const upload = await f.begin();
  assert.equal(upload.status, "initiated");
  assert.equal(upload.tenantId, "tenant-a");
  assert.equal(upload.projectId, "project-a");
  assert.match(upload.objectKey, /^tenant-a\/project-a\/media\/asset-1$/);
  assert.equal(upload.expectedParts, 1);
  assert.equal(f.reservations.get(upload.id).state, "reserved");
});

test("begin compensates provider upload and quota when repository persistence fails", async () => {
  const f = fixture();
  f.repository.createUpload = async () => { throw new Error("database down"); };
  await assert.rejects(f.begin(), /database down/);
  assert.ok(f.calls.some(x => x[0] === "abortMultipartUpload"));
  assert.equal(f.reservations.get("asset-1").state, "released");
});

test("begin rejects unsafe names, unsupported MIME, invalid digest and oversized media", async () => {
  const f = fixture();
  await assert.rejects(f.begin({ fileName: "../clip.mp4" }), /basename/);
  await assert.rejects(f.begin({ contentType: "application/octet-stream" }), /Unsupported/);
  await assert.rejects(f.begin({ checksum: "not-a-digest" }), /SHA-256/);
  await assert.rejects(f.begin({ size: MEDIA_INGEST_LIMITS.objectBytes + 1 }), /size/);
  assert.equal(f.uploads.size, 0);
});

test("begin rejects unverified principals and viewer roles", async () => {
  const f = fixture();
  await assert.rejects(f.begin({ principal: { ...principal(), verified: false } }), /Verified tenant principal/);
  await assert.rejects(f.begin({ principal: principal("viewer") }), /not permitted/);
});

test("part URL signing is bounded, unique, tenant-scoped and uploader-bound", async () => {
  const f = fixture();
  const upload = await f.begin();
  const urls = await f.service.createPartUrls({
    principal: principal(), uploadId: upload.id, partNumbers: [1]
  });
  assert.equal(urls.length, 1);
  assert.match(urls[0].url, /^https:/);
  await assert.rejects(f.service.createPartUrls({
    principal: principal("editor", "user-b"), uploadId: upload.id, partNumbers: [1]
  }), /uploader/);
  await assert.rejects(f.service.createPartUrls({
    principal: principal("editor", "user-a", "tenant-b"), uploadId: upload.id, partNumbers: [1]
  }), /not found/);
  await assert.rejects(f.service.createPartUrls({
    principal: principal(), uploadId: upload.id, partNumbers: [1, 1]
  }), /unique/);
});

test("part URL adapter must return credential-free HTTPS URLs", async () => {
  const f = fixture();
  const upload = await f.begin();
  f.storage.createPartUrl = async () => "http://insecure.example.test/upload";
  await assert.rejects(f.service.createPartUrls({
    principal: principal(), uploadId: upload.id, partNumbers: [1]
  }), /HTTPS/);
});

test("complete validates contiguous parts and verifies provider size and checksum", async () => {
  const f = fixture();
  const upload = await f.begin();
  await assert.rejects(f.service.completeUpload({
    principal: principal(), uploadId: upload.id, parts: []
  }), /expected multipart part/);
  const asset = await f.service.completeUpload({
    principal: principal(), uploadId: upload.id, parts: parts()
  });
  assert.equal(asset.status, "active");
  assert.equal(asset.size, 10);
  assert.equal(f.uploads.get(upload.id).status, "completed");
  assert.equal(f.reservations.get(upload.id).state, "committed");
});

test("complete rejects missing, duplicate and non-contiguous part numbers", async () => {
  const f = fixture();
  const upload = await f.begin();
  await assert.rejects(f.service.completeUpload({
    principal: principal(), uploadId: upload.id,
    parts: [{ partNumber: 2, etag: "etag" }]
  }), /contiguous/);
  await assert.rejects(f.service.completeUpload({
    principal: principal(), uploadId: upload.id,
    parts: [{ partNumber: 1, etag: "a" }, { partNumber: 1, etag: "b" }]
  }), /exactly once/);
  assert.equal(f.uploads.get(upload.id).status, "initiated");
});

test("integrity mismatch deletes completed provider object and releases quota", async () => {
  const f = fixture({ storedChecksum: "b".repeat(64) });
  const upload = await f.begin();
  await assert.rejects(f.service.completeUpload({
    principal: principal(), uploadId: upload.id, parts: parts()
  }), /does not match/);
  assert.ok(f.calls.some(x => x[0] === "deleteObject"));
  assert.equal(f.uploads.get(upload.id).status, "failed");
  assert.equal(f.reservations.get(upload.id).state, "released");
});

test("expired uploads are marked expired, aborted and quota released", async () => {
  const f = fixture();
  const upload = await f.begin();
  f.advance(MEDIA_INGEST_LIMITS.uploadTtlMs + 1);
  await assert.rejects(f.service.completeUpload({
    principal: principal(), uploadId: upload.id, parts: parts()
  }), /expired/);
  assert.equal(f.uploads.get(upload.id).status, "expired");
  assert.equal(f.reservations.get(upload.id).state, "released");
  assert.ok(f.calls.some(x => x[0] === "abortMultipartUpload"));
});

test("abort is idempotent and only affects the owning tenant", async () => {
  const f = fixture();
  const upload = await f.begin();
  assert.equal(await f.service.abortUpload({ principal: principal(), uploadId: upload.id }), true);
  assert.equal(await f.service.abortUpload({ principal: principal(), uploadId: upload.id }), false);
  assert.equal(f.uploads.get(upload.id).status, "aborted");
  assert.equal(f.reservations.get(upload.id).state, "released");
  assert.equal(await f.service.abortUpload({
    principal: principal("editor", "user-a", "tenant-b"), uploadId: upload.id
  }), false);
});

test("completed media can be listed and downloaded only with a short HTTPS URL", async () => {
  const f = fixture();
  const upload = await f.begin();
  await f.service.completeUpload({ principal: principal(), uploadId: upload.id, parts: parts() });
  const list = await f.service.listAssets({ principal: principal("viewer"), projectId: "project-a" });
  assert.equal(list.length, 1);
  const url = await f.service.createDownloadUrl({ principal: principal("viewer"), assetId: upload.id });
  assert.match(url, /^https:/);
  await assert.rejects(f.service.createDownloadUrl({
    principal: principal("viewer"), assetId: upload.id, expiresInSeconds: 3600
  }), /30 and 900/);
});

test("cross-tenant media lookups never disclose asset existence", async () => {
  const f = fixture();
  const upload = await f.begin();
  await f.service.completeUpload({ principal: principal(), uploadId: upload.id, parts: parts() });
  await assert.rejects(f.service.createDownloadUrl({
    principal: principal("viewer", "user-b", "tenant-b"), assetId: upload.id
  }), /not found/);
});

test("media deletion requires owner/admin permission and records durable delete state", async () => {
  const f = fixture();
  const upload = await f.begin();
  await f.service.completeUpload({ principal: principal(), uploadId: upload.id, parts: parts() });
  await assert.rejects(f.service.deleteAsset({
    principal: principal("editor"), assetId: upload.id
  }), /not permitted/);
  assert.equal(await f.service.deleteAsset({
    principal: principal("owner"), assetId: upload.id
  }), true);
  assert.equal(f.assets.get(upload.id).status, "deleted");
  assert.equal(f.reservations.get(upload.id).state, "released");
});

test("provider delete failure leaves asset unavailable for an operational retry", async () => {
  const f = fixture({ deleteError: new Error("provider unavailable") });
  const upload = await f.begin();
  await f.service.completeUpload({ principal: principal(), uploadId: upload.id, parts: parts() });
  await assert.rejects(f.service.deleteAsset({
    principal: principal("owner"), assetId: upload.id
  }), error => error.code === "ASSET_DELETE_PENDING");
  assert.equal(f.assets.get(upload.id).status, "deleting");
});

test("asset records never expose provider upload ids or signed upload URLs", async () => {
  const f = fixture();
  const upload = await f.begin();
  const urls = await f.service.createPartUrls({
    principal: principal(), uploadId: upload.id, partNumbers: [1]
  });
  assert.equal("providerUploadId" in upload, false);
  assert.equal("url" in upload, false);
  assert.equal("providerUploadId" in urls[0], false);
});


test("complete requires a clean security inspection before promoting the asset", async () => {
  const inspected = [];
  const f = fixture({ serviceOptions: {
    securityPipeline: { async inspect(input) { inspected.push(input); return { accepted: true, status: "clean", malware: { verdict: "clean" } }; } }
  } });
  const upload = await f.begin();
  const asset = await f.service.completeUpload({ principal: principal(), uploadId: upload.id, parts: parts() });
  assert.equal(asset.status, "active");
  assert.equal(inspected.length, 1);
  assert.equal(inspected[0].objectKey, upload.objectKey);
  assert.equal(inspected[0].checksum, hash);
});

test("complete fails closed when media inspection rejects a file", async () => {
  const f = fixture({ serviceOptions: {
    securityPipeline: { async inspect() { throw Object.assign(new Error("malware detected"), { code: "MALWARE_DETECTED" }); } }
  } });
  const upload = await f.begin();
  await assert.rejects(f.service.completeUpload({ principal: principal(), uploadId: upload.id, parts: parts() }), /malware detected/);
  assert.equal(f.uploads.get(upload.id).status, "failed");
  assert.equal(f.reservations.get(upload.id).state, "released");
  assert.ok(f.calls.some(x => x[0] === "deleteObject"));
  assert.equal(f.assets.has(upload.id), false);
});

test("complete does not promote media requiring manual security review", async () => {
  const f = fixture({ serviceOptions: {
    securityPipeline: { async inspect() { return { accepted: false, status: "review_required" }; } }
  } });
  const upload = await f.begin();
  await assert.rejects(f.service.completeUpload({ principal: principal(), uploadId: upload.id, parts: parts() }),
    error => error.code === "MEDIA_SECURITY_REVIEW_REQUIRED");
  assert.equal(f.assets.has(upload.id), false);
  assert.equal(f.uploads.get(upload.id).status, "failed");
});

test("media ingest rejects malformed security pipeline dependencies", () => {
  assert.throws(() => createMediaIngestService({
    repository: {}, storage: {}, quota: {}, idFactory: () => "x",
    securityPipeline: {}
  }), /repository/);
});
