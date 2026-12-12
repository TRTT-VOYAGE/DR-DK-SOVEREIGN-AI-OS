import test from "node:test";
import assert from "node:assert/strict";
import { createRenderSubmissionService } from "../prototype/render-submission-service.mjs";

const principal = { verified: true, tenantId: "tenant-1", subject: "user-1" };
function fixture(options = {}) {
  const calls = [];
  const admission = {
    async reserve(input) { calls.push(["reserve", input]); return { reservationId: "reservation-1", plan: "creator", resources: { complexityUnits: 10, estimatedOutputBytes: 5000 } }; },
    async release(input) { calls.push(["release", input]); if (options.releaseError) throw options.releaseError; return true; }
  };
  const queue = {
    async enqueue(input) {
      calls.push(["enqueue", input]);
      if (options.enqueueError) throw options.enqueueError;
      return options.job ?? { id: input.id, tenantId: principal.tenantId, projectId: input.projectId, status: "queued", payload: input.payload };
    },
    async get(id) { calls.push(["get", id]); return options.getJob ?? { id, tenantId: principal.tenantId, status: "queued" }; }
  };
  const service = createRenderSubmissionService({
    admission, queue,
    projectResolver: async input => {
      calls.push(["project", input]);
      if (options.projectError) throw options.projectError;
      return options.project ?? { id: input.projectId, tenantId: principal.tenantId };
    },
    idFactory: () => "job-1",
    clock: () => 1800000000000,
    onEvent: event => calls.push(["event", event])
  });
  return { service, calls };
}
const request = { sourceBytes: 1000, timeline: { tracks: [] }, output: { width: 1280, height: 720 } };
test("submission validates verified principal, project, idempotency key and revision", async () => {
  const f = fixture();
  await assert.rejects(f.service.submit({ principal: { ...principal, verified: false }, projectId: "project-1", idempotencyKey: "key-1", timelineRevision: 1, renderRequest: request }), error => error.code === "UNAUTHENTICATED");
  await assert.rejects(f.service.submit({ principal, projectId: "../project", idempotencyKey: "key-1", timelineRevision: 1, renderRequest: request }));
  await assert.rejects(f.service.submit({ principal, projectId: "project-1", idempotencyKey: "", timelineRevision: 1, renderRequest: request }));
  await assert.rejects(f.service.submit({ principal, projectId: "project-1", idempotencyKey: "key-1", timelineRevision: 0, renderRequest: request }));
});
test("submission checks project tenant ownership before reserving", async () => {
  const f = fixture({ project: { id: "project-1", tenantId: "other-tenant" } });
  await assert.rejects(f.service.submit({ principal, projectId: "project-1", idempotencyKey: "key-1", timelineRevision: 1, renderRequest: request }), error => error.code === "PROJECT_NOT_FOUND");
  assert.equal(f.calls.some(x => x[0] === "reserve"), false);
});
test("valid submission reserves resources and enqueues a versioned timeline snapshot", async () => {
  const f = fixture();
  const result = await f.service.submit({ principal, projectId: "project-1", idempotencyKey: "key-1", timelineRevision: 7, renderRequest: request });
  assert.equal(result.job.id, "job-1");
  assert.equal(result.reservationId, "reservation-1");
  const enqueue = f.calls.find(x => x[0] === "enqueue")[1];
  assert.equal(enqueue.idempotencyKey, "key-1");
  assert.equal(enqueue.payload.timelineRevision, 7);
  assert.equal(enqueue.payload.reservationId, "reservation-1");
  assert.deepEqual(enqueue.payload.timeline, { tracks: [] });
});
test("submission returns a cloned queue response", async () => {
  const f = fixture();
  const result = await f.service.submit({ principal, projectId: "project-1", idempotencyKey: "key-1", timelineRevision: 1, renderRequest: request });
  result.job.payload.timeline.tracks.push("local-mutation");
  const stored = f.calls.find(x => x[0] === "enqueue")[1];
  assert.deepEqual(stored.payload.timeline.tracks, []);
});
test("queue enqueue failure releases the reserved render capacity", async () => {
  const f = fixture({ enqueueError: new Error("queue down") });
  await assert.rejects(f.service.submit({ principal, projectId: "project-1", idempotencyKey: "key-1", timelineRevision: 1, renderRequest: request }), /queue down/);
  assert.equal(f.calls.some(x => x[0] === "release"), true);
});
test("failed quota compensation is surfaced as a distinct error", async () => {
  const f = fixture({ enqueueError: new Error("queue down"), releaseError: new Error("release down") });
  await assert.rejects(f.service.submit({ principal, projectId: "project-1", idempotencyKey: "key-1", timelineRevision: 1, renderRequest: request }), error => error.code === "COMPENSATION_FAILED");
});
test("cross-tenant queue response is rejected and reservation released", async () => {
  const f = fixture({ job: { id: "job-1", tenantId: "other", projectId: "project-1" } });
  await assert.rejects(f.service.submit({ principal, projectId: "project-1", idempotencyKey: "key-1", timelineRevision: 1, renderRequest: request }), error => error.code === "QUEUE_RESPONSE_INVALID");
  assert.equal(f.calls.some(x => x[0] === "release"), true);
});
test("submission emits a bounded event without embedding timeline data", async () => {
  const f = fixture();
  await f.service.submit({ principal, projectId: "project-1", idempotencyKey: "key-1", timelineRevision: 1, renderRequest: request });
  const event = f.calls.find(x => x[0] === "event")[1];
  assert.equal(event.type, "render.submitted");
  assert.equal("timeline" in event, false);
});
test("event sink errors do not fail a successful submission", async () => {
  const f = fixture();
  const service = createRenderSubmissionService({
    admission: { async reserve() { return { reservationId: "r1", plan: "free", resources: { complexityUnits: 1, estimatedOutputBytes: 1 } }; }, async release() {} },
    queue: { async enqueue(input) { return { id: input.id, tenantId: principal.tenantId, projectId: input.projectId }; }, async get() { return null; } },
    projectResolver: async input => ({ id: input.projectId, tenantId: principal.tenantId }),
    idFactory: () => "job-2", onEvent() { throw new Error("telemetry down"); }
  });
  const result = await service.submit({ principal, projectId: "project-1", idempotencyKey: "key-2", timelineRevision: 1, renderRequest: request });
  assert.equal(result.job.id, "job-2");
});
test("get returns null for missing or cross-tenant jobs", async () => {
  const f = fixture({ getJob: { id: "job-1", tenantId: "other-tenant" } });
  assert.equal(await f.service.get({ principal, jobId: "job-1" }), null);
});
test("get requires verified principal and safe job identifier", async () => {
  const f = fixture();
  await assert.rejects(f.service.get({ principal: { ...principal, verified: false }, jobId: "job-1" }), error => error.code === "UNAUTHENTICATED");
  await assert.rejects(f.service.get({ principal, jobId: "../job" }));
});
test("service factory requires all orchestration adapters", () => {
  assert.throws(() => createRenderSubmissionService(), /adapter is incomplete/);
});
