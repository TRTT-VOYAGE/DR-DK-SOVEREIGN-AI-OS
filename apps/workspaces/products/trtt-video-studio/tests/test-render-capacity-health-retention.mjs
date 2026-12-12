import test from "node:test";
import assert from "node:assert/strict";
import { createRenderCapacityGovernor, RenderCapacityError } from "../prototype/render-worker-capacity-governor.mjs";
import { createRenderQueueHealthEvaluator } from "../prototype/render-queue-health-evaluator.mjs";
import { createRenderArtifactRetentionService, RenderRetentionError } from "../prototype/render-artifact-retention.mjs";

function capacityFixture({ sample, active = [], tenantActive = [], reserve, release, now = 1800000000000 } = {}) {
  const calls = [];
  const governor = createRenderCapacityGovernor({
    telemetryProvider: { async sample() { calls.push(["sample"]); return sample ?? {
      cpuUtilization: 30, memoryUsedBytes: 1024 ** 3, memoryTotalBytes: 16 * 1024 ** 3,
      gpuUtilization: 20, gpuMemoryUsedBytes: 1024 ** 3, gpuMemoryTotalBytes: 8 * 1024 ** 3,
      sampledAt: new Date(now).toISOString()
    }; } },
    leaseRepository: {
      async listActive(input) { calls.push(["list", input]); return input.tenantId ? tenantActive : active; },
      async reserve(input) { calls.push(["reserve", input]); return reserve ?? { id: "lease-1" }; },
      async release(input) { calls.push(["release", input]); return release ?? true; },
      async expire(input) { calls.push(["expire", input]); return []; }
    },
    clock: () => now, minWorkers: 1, maxWorkers: 8, tenantLimit: 2
  });
  return { governor, calls };
}
test("capacity governor derives safe worker count from memory and CPU telemetry", async () => {
  const f = capacityFixture();
  const result = await f.governor.capacity();
  assert.ok(result.targetWorkers >= 1 && result.targetWorkers <= 8);
  assert.equal(result.reason, "NOMINAL");
  assert.ok(result.availableSlots >= 0);
});
test("capacity governor clamps host pressure to zero workers", async () => {
  const f = capacityFixture({ sample: {
    cpuUtilization: 99, memoryUsedBytes: 1024 ** 3, memoryTotalBytes: 16 * 1024 ** 3,
    sampledAt: new Date(1800000000000).toISOString()
  } });
  assert.equal((await f.governor.capacity()).targetWorkers, 0);
});
test("capacity governor halves target at CPU soft limit", async () => {
  const a = capacityFixture();
  const b = capacityFixture({ sample: {
    cpuUtilization: 80, memoryUsedBytes: 1024 ** 3, memoryTotalBytes: 16 * 1024 ** 3,
    sampledAt: new Date(1800000000000).toISOString()
  } });
  assert.ok((await b.governor.capacity()).targetWorkers <= (await a.governor.capacity()).targetWorkers);
});
test("capacity governor reduces GPU-saturated capacity", async () => {
  const f = capacityFixture({ sample: {
    cpuUtilization: 10, memoryUsedBytes: 1024 ** 3, memoryTotalBytes: 16 * 1024 ** 3,
    gpuUtilization: 99, sampledAt: new Date(1800000000000).toISOString()
  } });
  assert.equal((await f.governor.capacity()).targetWorkers, 1);
});
test("capacity governor rejects stale or inconsistent telemetry", async () => {
  const stale = capacityFixture({ sample: {
    cpuUtilization: 10, memoryUsedBytes: 0, memoryTotalBytes: 1000,
    sampledAt: new Date(0).toISOString()
  } });
  await assert.rejects(stale.governor.capacity(), error => error.code === "STALE_TELEMETRY");
  const invalid = capacityFixture({ sample: {
    cpuUtilization: 10, memoryUsedBytes: 2000, memoryTotalBytes: 1000,
    sampledAt: new Date(1800000000000).toISOString()
  } });
  await assert.rejects(invalid.governor.capacity(), error => error.code === "INVALID_TELEMETRY");
});
test("capacity governor enforces tenant-specific active lease limit", async () => {
  const f = capacityFixture({ tenantActive: [{ tenantId: "tenant-1" }, { tenantId: "tenant-1" }] });
  await assert.rejects(f.governor.reserve({ tenantId: "tenant-1", workerId: "worker-1" }),
    error => error.code === "TENANT_CAPACITY_EXHAUSTED");
});
test("capacity governor reserves a lease only when slots are available", async () => {
  const f = capacityFixture();
  const lease = await f.governor.reserve({ tenantId: "tenant-1", workerId: "worker-1" });
  assert.equal(lease.id, "lease-1");
  assert.equal(lease.tenantId, "tenant-1");
  assert.equal(f.calls.some(x => x[0] === "reserve"), true);
});
test("capacity governor rejects exhausted global capacity", async () => {
  const f = capacityFixture({ sample: {
    cpuUtilization: 99, memoryUsedBytes: 0, memoryTotalBytes: 16 * 1024 ** 3,
    sampledAt: new Date(1800000000000).toISOString()
  } });
  await assert.rejects(f.governor.reserve({ tenantId: "tenant-1", workerId: "worker-1" }),
    error => error.code === "CAPACITY_EXHAUSTED");
});
test("capacity governor validates lease identifiers and bounds", async () => {
  const f = capacityFixture();
  await assert.rejects(f.governor.reserve({ tenantId: "../tenant", workerId: "worker-1" }));
  await assert.rejects(f.governor.reserve({ tenantId: "tenant-1", workerId: "../worker" }));
  await assert.rejects(f.governor.reserve({ tenantId: "tenant-1", workerId: "worker-1", ttlMs: 1 }));
});
test("capacity governor releases and reconciles tenant leases", async () => {
  const f = capacityFixture();
  await f.governor.release({ tenantId: "tenant-1", leaseId: "lease-1", workerId: "worker-1" });
  const result = await f.governor.reconcile();
  assert.equal(result.expired, 0);
  assert.equal(f.calls.some(x => x[0] === "expire"), true);
});
test("capacity governor requires injected telemetry and lease adapters", () => {
  assert.throws(() => createRenderCapacityGovernor(), /telemetry provider/);
});
function healthFixture({ counts = {}, oldestQueuedMs = 0, expiredLeases = 0, healthy = 2, registered = 2, thresholds = {} } = {}) {
  const evaluator = createRenderQueueHealthEvaluator({
    queueMetrics: { async snapshot() { return { counts, oldestQueuedMs, expiredLeases }; } },
    workerMetrics: { async snapshot() { return { healthy, registered }; } },
    clock: () => 1800000000000, thresholds
  });
  return evaluator;
}
test("queue health evaluator reports healthy queue and workers", async () => {
  const result = await healthFixture({ counts: { queued: 2, running: 1, succeeded: 20, failed: 1 } }).evaluate();
  assert.equal(result.status, "healthy");
  assert.equal(result.totals.total, 24);
  assert.equal(result.workers.healthy, 2);
});
test("queue health evaluator reports queue depth, age and worker degradation", async () => {
  const result = await healthFixture({
    counts: { queued: 1000 }, oldestQueuedMs: 60 * 60 * 1000,
    healthy: 0, thresholds: { maxQueued: 100, maxOldestQueuedMs: 60000, minHealthyWorkers: 1 }
  }).evaluate();
  assert.equal(result.status, "degraded");
  assert.equal(result.checks.filter(item => !item.ok).length, 3);
});
test("queue health evaluator computes completed-job failure ratio", async () => {
  const result = await healthFixture({
    counts: { succeeded: 8, failed: 2 }, thresholds: { maxFailureRatio: 0.1 }
  }).evaluate();
  assert.equal(result.failureRatio, 0.2);
  assert.equal(result.status, "degraded");
});
test("queue health evaluator detects expired leases", async () => {
  const result = await healthFixture({ expiredLeases: 1 }).evaluate();
  assert.equal(result.status, "degraded");
});
test("queue health evaluator validates metric counters and threshold ranges", async () => {
  await assert.rejects(healthFixture({ counts: { queued: -1 } }).evaluate());
  assert.throws(() => createRenderQueueHealthEvaluator({
    queueMetrics: { snapshot() {} }, workerMetrics: { snapshot() {} }, thresholds: { maxFailureRatio: 2 }
  }));
});
test("queue health evaluator requires metrics providers", () => {
  assert.throws(() => createRenderQueueHealthEvaluator(), /providers are required/);
});
function retentionFixture(options = {}) {
  const { row, rows, deleteError, mark = true, now = 1800000000000 } = options;
  const calls = [];
  const repository = {
    async getArtifact(input) { calls.push(["get", input]); return Object.hasOwn(options, "row") ? row : {
      id: "artifact-1", tenantId: "tenant-1", objectKey: "tenant-1/project-1/renders/job-1.mp4",
      status: "active", createdAt: new Date(now - 40 * 86400000).toISOString(),
      retentionUntil: new Date(now - 2 * 86400000).toISOString(), legalHold: false, version: 3
    }; },
    async listExpiredArtifacts(input) { calls.push(["list", input]); return rows ?? []; },
    async markDeleting(input) { calls.push(["mark", input]); return mark; },
    async finalizeDelete(input) { calls.push(["finalize", input]); return true; }
  };
  const storage = { async deleteObject(input) { calls.push(["delete", input]); if (deleteError) throw deleteError; } };
  const service = createRenderArtifactRetentionService({ repository, storage, clock: () => now, batchLimit: 10 });
  return { service, calls };
}
test("retention refuses to delete an artifact under legal hold", async () => {
  const f = retentionFixture({ row: { id: "artifact-1", tenantId: "tenant-1", status: "active", legalHold: true } });
  assert.equal((await f.service.deleteOne({ tenantId: "tenant-1", artifactId: "artifact-1" })).status, "held");
  assert.equal(f.calls.some(x => x[0] === "delete"), false);
});
test("retention enforces minimum retention even when caller requests deletion", async () => {
  const now = 1800000000000;
  const f = retentionFixture({ now, row: {
    id: "artifact-1", tenantId: "tenant-1", status: "active", legalHold: false,
    createdAt: new Date(now - 1000).toISOString(), retentionUntil: new Date(now - 1000).toISOString()
  } });
  assert.equal((await f.service.deleteOne({ tenantId: "tenant-1", artifactId: "artifact-1" })).status, "retained");
});
test("retention performs two-phase storage deletion and tombstone", async () => {
  const f = retentionFixture();
  const result = await f.service.deleteOne({ tenantId: "tenant-1", artifactId: "artifact-1" });
  assert.equal(result.status, "deleted");
  assert.equal(f.calls.some(x => x[0] === "mark"), true);
  assert.equal(f.calls.some(x => x[0] === "delete"), true);
  assert.equal(f.calls.some(x => x[0] === "finalize"), true);
});
test("retention does not delete when compare-and-set marking fails", async () => {
  const f = retentionFixture({ mark: false });
  assert.equal((await f.service.deleteOne({ tenantId: "tenant-1", artifactId: "artifact-1" })).status, "conflict");
  assert.equal(f.calls.some(x => x[0] === "delete"), false);
});
test("retention preserves retryable state when provider deletion fails", async () => {
  const f = retentionFixture({ deleteError: new Error("storage offline") });
  await assert.rejects(f.service.deleteOne({ tenantId: "tenant-1", artifactId: "artifact-1" }),
    error => error instanceof RenderRetentionError && error.code === "DELETE_PENDING");
  assert.equal(f.calls.some(x => x[0] === "finalize"), false);
});
test("retention run returns bounded counts and never crosses tenants", async () => {
  const f = retentionFixture({ rows: [
    { id: "artifact-1", tenantId: "tenant-1", legalHold: true },
    { id: "artifact-2", tenantId: "other-tenant", legalHold: false }
  ] });
  const result = await f.service.run({ tenantId: "tenant-1" });
  assert.equal(result.held, 1);
  assert.equal(result.results[1].status, "skipped");
  assert.equal(f.calls.some(x => x[0] === "delete"), false);
});
test("retention validates batch size, tenant IDs and cutoff timestamp", async () => {
  assert.throws(() => createRenderArtifactRetentionService({ batchLimit: 201 }));
  const f = retentionFixture();
  await assert.rejects(f.service.run({ tenantId: "../tenant" }));
  await assert.rejects(f.service.run({ tenantId: "tenant-1", before: "bad-date" }));
});
test("retention treats already deleted and missing artifacts idempotently", async () => {
  const f = retentionFixture({ row: null });
  assert.equal((await f.service.deleteOne({ tenantId: "tenant-1", artifactId: "artifact-1" })).status, "not_found");
});
