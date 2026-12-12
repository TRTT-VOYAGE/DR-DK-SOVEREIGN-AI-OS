import test from "node:test";
import assert from "node:assert/strict";
import { transitionRenderJob } from "../prototype/render-job-transition-guard.mjs";
const base = { id: "job-1", tenantId: "tenant-1", projectId: "project-1", status: "queued", progress: 0, version: 1, workerId: null, leaseUntil: null, outputKey: null, manifestHash: null, errorCode: null };
const at = "2026-12-04T10:00:00Z";
test("queued job can transition to running with worker lease", () => {
  const next = transitionRenderJob(base, { to: "running", expectedVersion: 1, actor: { type: "worker" }, workerId: "worker-1", leaseUntil: "2026-12-04T10:02:00Z", at });
  assert.equal(next.status, "running");
  assert.equal(next.version, 2);
  assert.equal(next.attempts, 1);
});
test("running job can succeed only with output and manifest hash", () => {
  const running = { ...base, status: "running", progress: 80, version: 2, workerId: "worker-1", leaseUntil: "2026-12-04T10:02:00Z" };
  const next = transitionRenderJob(running, { to: "succeeded", expectedVersion: 2, actor: { type: "worker" }, outputKey: "output-1", manifestHash: "a".repeat(64), at });
  assert.equal(next.progress, 100);
  assert.equal(next.outputKey, "output-1");
  assert.equal(next.workerId, null);
});
test("running job can retry to queued and clears lease and progress", () => {
  const running = { ...base, status: "running", progress: 70, version: 2, workerId: "worker-1", leaseUntil: "2026-12-04T10:02:00Z" };
  const next = transitionRenderJob(running, { to: "queued", expectedVersion: 2, actor: { type: "system" }, at, availableAt: at });
  assert.equal(next.progress, 0);
  assert.equal(next.workerId, null);
  assert.equal(next.leaseUntil, null);
});
test("running job can fail with normalized error code", () => {
  const running = { ...base, status: "running", version: 2, workerId: "worker-1", leaseUntil: "2026-12-04T10:02:00Z" };
  const next = transitionRenderJob(running, { to: "failed", expectedVersion: 2, actor: { type: "worker" }, errorCode: "ENCODER_FAILED", at });
  assert.equal(next.status, "failed");
  assert.equal(next.errorCode, "ENCODER_FAILED");
});
test("owner and admin can cancel queued or running jobs", () => {
  const next = transitionRenderJob(base, { to: "cancelled", expectedVersion: 1, actor: { type: "owner" }, at });
  assert.equal(next.status, "cancelled");
});
test("failed job requires explicit administrator retry", () => {
  const failed = { ...base, status: "failed", version: 2, errorCode: "ENCODER_FAILED", completedAt: at };
  assert.throws(() => transitionRenderJob(failed, { to: "queued", expectedVersion: 2, actor: { type: "owner" }, at }));
  const next = transitionRenderJob(failed, { to: "queued", expectedVersion: 2, actor: { type: "admin", explicitRetry: true }, at });
  assert.equal(next.status, "queued");
});
test("rejects terminal transitions and invalid actor permissions", () => {
  const succeeded = { ...base, status: "succeeded", progress: 100, version: 2, outputKey: "output-1", manifestHash: "a".repeat(64) };
  assert.throws(() => transitionRenderJob(succeeded, { to: "queued", expectedVersion: 2, actor: { type: "admin", explicitRetry: true }, at }));
  assert.throws(() => transitionRenderJob(base, { to: "running", expectedVersion: 1, actor: { type: "owner" }, workerId: "worker-1", leaseUntil: "2026-12-04T10:02:00Z", at }));
});
test("rejects stale version and invalid leases", () => {
  assert.throws(() => transitionRenderJob(base, { to: "running", expectedVersion: 0, actor: { type: "worker" }, workerId: "worker-1", leaseUntil: "2026-12-04T10:02:00Z", at }), error => error.code === "VERSION_CONFLICT");
  assert.throws(() => transitionRenderJob(base, { to: "running", expectedVersion: 1, actor: { type: "worker" }, workerId: "worker-1", leaseUntil: at, at }), error => error.code === "INVALID_LEASE");
});
test("rejects malformed state invariants before transitions", () => {
  assert.throws(() => transitionRenderJob({ ...base, status: "running" }, { to: "cancelled", expectedVersion: 1, actor: { type: "owner" }, at }), error => error.code === "LEASE_REQUIRED");
  assert.throws(() => transitionRenderJob({ ...base, status: "failed" }, { to: "queued", expectedVersion: 1, actor: { type: "admin", explicitRetry: true }, at }), error => error.code === "ERROR_CODE_REQUIRED");
});
