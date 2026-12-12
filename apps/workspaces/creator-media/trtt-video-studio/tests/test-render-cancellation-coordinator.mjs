import test from "node:test";
import assert from "node:assert/strict";
import { createRenderCancellationCoordinator } from "../prototype/render-cancellation-coordinator.mjs";
const principal = { verified: true, tenantId: "tenant-1", subject: "user-1", role: "owner" };
function fixture(options = {}) {
  const calls = [];
  const job = Object.hasOwn(options, "job") ? options.job : {
    id: "job-1", tenantId: "tenant-1", subject: "user-1", status: "running", version: 4,
    workerId: "worker-1", stagingKey: "tenant-1/project-1/staging/job-1",
    reservationId: "reservation-1"
  };
  const repository = {
    async get(input) { calls.push(["get", input]); return job; },
    async requestCancellation(input) { calls.push(["request", input]); return options.requested !== false; },
    async finishCancellation(input) { calls.push(["finish", input]); }
  };
  const queue = { async cancel(id) { calls.push(["cancel", id]); if (options.queueError) throw options.queueError; return { status: "cancelled" }; } };
  const workerRegistry = { async signalCancel(input) { calls.push(["signal", input]); if (options.signalError) throw options.signalError; } };
  const storage = { async deleteObject(input) { calls.push(["delete", input]); if (options.storageError) throw options.storageError; } };
  const admission = { async release(input) { calls.push(["release", input]); if (options.releaseError) throw options.releaseError; } };
  const coordinator = createRenderCancellationCoordinator({
    repository, queue, workerRegistry, storage, admission,
    clock: () => 1800000000000, onEvent: event => calls.push(["event", event])
  });
  return { coordinator, calls };
}
test("cancellation requests intent, signals worker, cancels queue, cleans staging and releases capacity", async () => {
  const f = fixture();
  const result = await f.coordinator.cancel({ principal, jobId: "job-1" });
  assert.equal(result.status, "cancelled");
  assert.deepEqual(f.calls.filter(x => ["request", "signal", "cancel", "delete", "release", "finish"].includes(x[0])).map(x => x[0]),
    ["request", "signal", "cancel", "delete", "release", "finish"]);
});
test("cancellation is idempotent for terminal jobs", async () => {
  const f = fixture({ job: { id: "job-1", tenantId: "tenant-1", status: "succeeded", version: 5 } });
  const result = await f.coordinator.cancel({ principal, jobId: "job-1" });
  assert.equal(result.idempotent, true);
  assert.equal(f.calls.some(x => x[0] === "cancel"), false);
});
test("cancellation returns not_found for cross-tenant or missing jobs", async () => {
  const f = fixture({ job: null });
  assert.equal((await f.coordinator.cancel({ principal, jobId: "job-1" })).status, "not_found");
});
test("cancellation requires verified identity and owner authorization", async () => {
  const f = fixture();
  await assert.rejects(f.coordinator.cancel({ principal: { ...principal, verified: false }, jobId: "job-1" }), error => error.code === "UNAUTHENTICATED");
  await assert.rejects(f.coordinator.cancel({ principal: { ...principal, role: "editor", subject: "other-user" }, jobId: "job-1" }), error => error.code === "FORBIDDEN");
});
test("cancellation reports cleanup failures while still attempting remaining stages", async () => {
  const f = fixture({ signalError: new Error("signal failed"), storageError: new Error("delete failed"), releaseError: new Error("release failed") });
  const result = await f.coordinator.cancel({ principal, jobId: "job-1" });
  assert.equal(result.status, "cleanup_pending");
  assert.deepEqual(result.failures.map(x => x.stage), ["worker_signal", "staging_cleanup", "capacity_release"]);
  assert.equal(f.calls.some(x => x[0] === "finish"), true);
});
test("cancellation reports queue failure but still releases capacity", async () => {
  const f = fixture({ queueError: new Error("queue down") });
  const result = await f.coordinator.cancel({ principal, jobId: "job-1" });
  assert.equal(result.status, "cleanup_pending");
  assert.equal(f.calls.some(x => x[0] === "release"), true);
});
test("cancellation uses CAS intent and returns conflict when request loses race", async () => {
  const f = fixture({ requested: false });
  assert.equal((await f.coordinator.cancel({ principal, jobId: "job-1" })).status, "conflict");
  assert.equal(f.calls.some(x => x[0] === "signal"), false);
});
test("cancellation validates identifiers and adapter contracts", () => {
  const f = fixture();
  assert.throws(() => createRenderCancellationCoordinator(), /adapter is incomplete/);
  assert.rejects(f.coordinator.cancel({ principal, jobId: "../bad" }));
});
