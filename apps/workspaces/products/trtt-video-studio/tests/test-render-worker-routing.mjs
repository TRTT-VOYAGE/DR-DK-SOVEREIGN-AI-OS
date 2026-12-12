import test from "node:test";
import assert from "node:assert/strict";
import { createRenderCapabilityRegistry } from "../prototype/render-engine-capability-registry.mjs";
import { createRenderWorkerRouter } from "../prototype/render-worker-router.mjs";

const now = 1800000000000;
function worker(workerId, patch = {}) {
  return {
    workerId, pool: "default", codecs: ["h264", "aac"], containers: ["iso-bmff", "webm"],
    maxWidth: 3840, maxHeight: 2160, maxFrameRate: 60, gpu: false,
    memoryBytes: 8 * 1024 ** 3, ...patch
  };
}
test("capability registry validates workers and normalizes sorted capability values", () => {
  const registry = createRenderCapabilityRegistry({ clock: () => now });
  const result = registry.report(worker("worker-1", { codecs: ["AAC", "H264"] }));
  assert.deepEqual(result.codecs, ["aac", "h264"]);
  assert.equal(result.expiresAt, new Date(now + 60000).toISOString());
});
test("capability registry rejects duplicate and malformed codecs", () => {
  const registry = createRenderCapabilityRegistry();
  assert.throws(() => registry.report(worker("worker-1", { codecs: ["h264", "H264"] })));
  assert.throws(() => registry.report(worker("worker-1", { codecs: ["bad codec"] })));
});
test("capability registry rejects unsafe identifiers and invalid hardware limits", () => {
  const registry = createRenderCapabilityRegistry();
  assert.throws(() => registry.report(worker("../worker")));
  assert.throws(() => registry.report(worker("worker-1", { maxWidth: 0 })));
  assert.throws(() => registry.report(worker("worker-1", { memoryBytes: 0 })));
});
test("capability registry rejects capacity overflow", () => {
  const registry = createRenderCapabilityRegistry({ maxWorkers: 1 });
  registry.report(worker("worker-1"));
  assert.throws(() => registry.report(worker("worker-2")), error => error.code === "REGISTRY_FULL");
});
test("capability heartbeat refreshes lease and remove is idempotent", () => {
  let time = now;
  const registry = createRenderCapabilityRegistry({ clock: () => time, ttlMs: 10000 });
  registry.report(worker("worker-1"));
  time += 5000;
  assert.equal(Date.parse(registry.heartbeat("worker-1").expiresAt), time + 10000);
  assert.equal(registry.remove("worker-1"), true);
  assert.equal(registry.remove("worker-1"), false);
});
test("capability registry prunes expired workers before matching", () => {
  let time = now;
  const registry = createRenderCapabilityRegistry({ clock: () => time, ttlMs: 5000 });
  registry.report(worker("worker-1"));
  time += 5001;
  assert.equal(registry.prune().length, 1);
  assert.equal(registry.findEligible({ codecs: ["h264"] }).length, 0);
});
test("capability registry matches codec, container, dimensions, fps, GPU and memory", () => {
  const registry = createRenderCapabilityRegistry({ clock: () => now });
  registry.report(worker("cpu-1"));
  registry.report(worker("gpu-1", { gpu: true, maxWidth: 7680, maxHeight: 4320, maxFrameRate: 120, codecs: ["h264", "hevc", "av1"], memoryBytes: 32 * 1024 ** 3 }));
  assert.deepEqual(registry.findEligible({ codecs: ["av1"], width: 3840, height: 2160, frameRate: 60, gpu: true }).map(x => x.workerId), ["gpu-1"]);
  assert.equal(registry.findEligible({ codecs: ["prores"] }).length, 0);
});
test("capability list filters pool and hides expired entries", () => {
  let time = now;
  const registry = createRenderCapabilityRegistry({ clock: () => time, ttlMs: 5000 });
  registry.report(worker("worker-1"));
  registry.report(worker("worker-2", { pool: "gpu" }));
  assert.equal(registry.list({ pool: "gpu" }).length, 1);
  time += 6000;
  assert.equal(registry.list().length, 0);
  assert.equal(registry.list({ includeExpired: true }).length, 2);
});
test("worker router chooses least-loaded capable worker with deterministic tie-break", async () => {
  const registry = createRenderCapabilityRegistry({ clock: () => now });
  registry.report(worker("worker-b"));
  registry.report(worker("worker-a"));
  const router = createRenderWorkerRouter({
    registry,
    capacityProvider: { async available({ workerId }) { return { available: true, activeJobs: workerId === "worker-b" ? 2 : 1 }; } }
  });
  const result = await router.route({
    tenantId: "tenant-1", job: { id: "job-1", tenantId: "tenant-1", projectId: "project-1" },
    requirements: { codecs: ["h264"], width: 1920, height: 1080, frameRate: 30 }
  });
  assert.equal(result.selected.workerId, "worker-a");
});
test("worker router prefers GPU only after load is equal", async () => {
  const registry = createRenderCapabilityRegistry({ clock: () => now });
  registry.report(worker("cpu-1"));
  registry.report(worker("gpu-1", { gpu: true }));
  const router = createRenderWorkerRouter({ registry, capacityProvider: { async available() { return { available: true, activeJobs: 0 }; } } });
  const result = await router.route({ tenantId: "tenant-1", job: { id: "job-1", tenantId: "tenant-1", projectId: "project-1" }, requirements: { codecs: ["h264"] } });
  assert.equal(result.selected.workerId, "gpu-1");
});
test("worker router rejects cross-tenant jobs and unavailable worker capacity", async () => {
  const registry = createRenderCapabilityRegistry({ clock: () => now });
  registry.report(worker("worker-1"));
  const router = createRenderWorkerRouter({ registry, capacityProvider: { async available() { return { available: false, activeJobs: 4 }; } } });
  await assert.rejects(router.route({ tenantId: "tenant-1", job: { id: "job-1", tenantId: "tenant-2" }, requirements: {} }), error => error.code === "TENANT_MISMATCH");
  await assert.rejects(router.route({ tenantId: "tenant-1", job: { id: "job-1", tenantId: "tenant-1" }, requirements: {} }), error => error.code === "NO_AVAILABLE_WORKER");
});
test("worker router rejects unsupported media requirements", async () => {
  const registry = createRenderCapabilityRegistry({ clock: () => now });
  registry.report(worker("worker-1"));
  const router = createRenderWorkerRouter({ registry, capacityProvider: { async available() { return { available: true, activeJobs: 0 }; } } });
  await assert.rejects(router.route({ tenantId: "tenant-1", job: { id: "job-1", tenantId: "tenant-1" }, requirements: { codecs: ["av1"] } }), error => error.code === "NO_CAPABLE_WORKER");
});
test("worker router enforces pool isolation", async () => {
  const registry = createRenderCapabilityRegistry({ clock: () => now });
  registry.report(worker("worker-1", { pool: "default" }));
  const router = createRenderWorkerRouter({
    registry, poolPolicy: () => "premium",
    capacityProvider: { async available() { return { available: true, activeJobs: 0 }; } }
  });
  await assert.rejects(router.route({ tenantId: "tenant-1", job: { id: "job-1", tenantId: "tenant-1" }, requirements: {} }), error => error.code === "NO_CAPABLE_WORKER");
});
test("worker router validates dependencies and candidate bounds", () => {
  assert.throws(() => createRenderWorkerRouter(), /incomplete/);
  const registry = createRenderCapabilityRegistry();
  assert.throws(() => createRenderWorkerRouter({ registry, capacityProvider: { available() {} }, maxCandidates: 101 }));
});
