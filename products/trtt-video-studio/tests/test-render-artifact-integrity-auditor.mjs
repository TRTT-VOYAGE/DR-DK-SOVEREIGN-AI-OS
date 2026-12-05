import test from "node:test";
import assert from "node:assert/strict";
import { createRenderArtifactIntegrityAuditor } from "../prototype/render-artifact-integrity-auditor.mjs";
const hash = "a".repeat(64);
function fixture({ artifacts, storageError, actualHash = hash, actualSize = 100 } = {}) {
  const calls = [];
  const auditor = createRenderArtifactIntegrityAuditor({
    repository: { async listPublishedArtifacts(input) { calls.push(["list", input]); return artifacts ?? [{
      id: "artifact-1", tenantId: "tenant-1", projectId: "project-1", jobId: "job-1",
      status: "published", objectKey: "tenant-1/project-1/renders/job-1.mp4",
      checksum: hash, size: 100, manifest: {
        tenantId: "tenant-1", projectId: "project-1", renderJobId: "job-1",
        output: { checksum: hash, size: 100 }
      }
    }]; } },
    storage: { async inspectObject(input) { calls.push(["inspect", input]); if (storageError) throw storageError; return { checksum: actualHash, size: actualSize }; } },
    manifestVerifier: { async verify() { return { valid: true }; } },
    findings: { async append(input) { calls.push(["finding", input]); } },
    clock: () => 1800000000000, concurrency: 2
  });
  return { auditor, calls };
}
test("audits valid artifacts and returns aggregate integrity status", async () => {
  const f = fixture();
  const result = await f.auditor.audit({ tenantId: "tenant-1", projectId: "project-1" });
  assert.equal(result.status, "verified");
  assert.equal(result.checked, 1);
  assert.equal(result.verified, 1);
  assert.equal(f.calls.some(x => x[0] === "inspect"), true);
});
test("records checksum and size mismatch as critical findings", async () => {
  const f = fixture({ actualHash: "b".repeat(64), actualSize: 99 });
  const result = await f.auditor.audit({ tenantId: "tenant-1" });
  assert.equal(result.status, "attention_required");
  assert.equal(result.findingCount, 2);
  assert.equal(f.calls.some(x => x[0] === "finding"), true);
});
test("records storage unavailable without mutating artifact state", async () => {
  const f = fixture({ storageError: new Error("provider down") });
  const result = await f.auditor.audit({ tenantId: "tenant-1" });
  assert.equal(result.results[0].findings[0].code, "STORAGE_OBJECT_UNAVAILABLE");
  assert.equal(f.calls.some(x => x[0] === "delete"), false);
});
test("detects tenant and manifest scope mismatch", async () => {
  const f = fixture({ artifacts: [{
    id: "artifact-1", tenantId: "other-tenant", projectId: "project-2", jobId: "job-2",
    status: "published", objectKey: "tenant-1/project-1/renders/job-1.mp4", checksum: hash, size: 100,
    manifest: { tenantId: "other-tenant", projectId: "wrong", renderJobId: "wrong", output: { checksum: hash, size: 100 } }
  }] });
  const result = await f.auditor.audit({ tenantId: "tenant-1" });
  assert.ok(result.findingCount >= 1);
});
test("detects unsafe object keys and invalid checksums", async () => {
  const f = fixture({ artifacts: [{
    id: "artifact-1", tenantId: "tenant-1", projectId: "project-1", jobId: "job-1",
    status: "published", objectKey: "../secret", checksum: "bad", size: 100,
    manifest: {}
  }] });
  const result = await f.auditor.audit({ tenantId: "tenant-1" });
  assert.ok(result.findingCount >= 2);
  assert.equal(f.calls.some(x => x[0] === "inspect"), false);
});
test("auditor enforces bounded batches and adapter contracts", async () => {
  const f = fixture();
  await assert.rejects(f.auditor.audit({ tenantId: "tenant-1", limit: 201 }));
  assert.throws(() => createRenderArtifactIntegrityAuditor(), /adapter is incomplete/);
});
test("auditor never returns manifest payloads or object keys in findings", async () => {
  const f = fixture({ actualHash: "b".repeat(64) });
  const result = await f.auditor.audit({ tenantId: "tenant-1" });
  const encoded = JSON.stringify(result);
  assert.equal(encoded.includes("renders/job-1.mp4"), false);
  assert.equal(encoded.includes("outputKey"), false);
});
