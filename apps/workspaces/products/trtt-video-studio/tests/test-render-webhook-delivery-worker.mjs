import test from "node:test";
import assert from "node:assert/strict";
import { createRenderWebhookDeliveryWorker } from "../prototype/render-webhook-delivery-worker.mjs";
const now = 1800000000000;
function fixture(options = {}) {
  const calls = [];
  const delivery = options.delivery ?? {
    id: "delivery-1", eventId: "event-1", eventType: "render.completed",
    tenantId: "tenant-1", endpointUrl: "https://hooks.example.test/render",
    secretRef: "vault/webhook-key", body: { jobId: "job-1" }, attempts: 1
  };
  const repository = {
    async claim(input) { calls.push(["claim", input]); return options.noDelivery ? null : delivery; },
    async markDelivered(input) { calls.push(["delivered", input]); },
    async scheduleRetry(input) { calls.push(["retry", input]); },
    async markDeadLetter(input) { calls.push(["dead", input]); }
  };
  const transport = {
    async post(input) { calls.push(["post", input]); if (options.transportError) throw options.transportError; return options.response ?? { status: 204 }; }
  };
  const worker = createRenderWebhookDeliveryWorker({
    repository, transport, allowedHosts: ["hooks.example.test"],
    secretResolver: async input => { calls.push(["secret", input]); return "k".repeat(32); },
    clock: () => now, maxAttempts: options.maxAttempts ?? 8,
    onEvent: event => calls.push(["event", event])
  });
  return { worker, calls };
}
test("idle worker returns without invoking transport", async () => {
  const f = fixture({ noDelivery: true });
  assert.deepEqual(await f.worker.deliverOne(), { status: "idle" });
  assert.equal(f.calls.some(x => x[0] === "post"), false);
});
test("delivers webhook with signed exact body and stable event headers", async () => {
  const f = fixture();
  const result = await f.worker.deliverOne();
  assert.equal(result.status, "delivered");
  const post = f.calls.find(x => x[0] === "post")[1];
  assert.equal(post.headers["x-trtt-event-id"], "event-1");
  assert.equal(post.headers["x-trtt-event-type"], "render.completed");
  assert.match(post.headers["x-trtt-signature"], /^t=1800000000,v1=/);
  assert.equal(post.redirect, "error");
  assert.equal(f.calls.some(x => x[0] === "delivered"), true);
});
test("retries retryable remote statuses and dead-letters permanent statuses", async () => {
  for (const status of [408, 425, 429, 500, 503]) {
    const f = fixture({ response: { status } });
    assert.equal((await f.worker.deliverOne()).status, "retry");
    assert.equal(f.calls.some(x => x[0] === "retry"), true);
  }
  for (const status of [400, 401, 403, 404, 410]) {
    const f = fixture({ response: { status } });
    assert.equal((await f.worker.deliverOne()).status, "dead_letter");
    assert.equal(f.calls.some(x => x[0] === "dead"), true);
  }
});
test("dead-letters retryable status after maximum attempts", async () => {
  const f = fixture({ response: { status: 503 }, delivery: {
    id: "delivery-1", eventId: "event-1", eventType: "render.completed", tenantId: "tenant-1",
    endpointUrl: "https://hooks.example.test", secretRef: "vault/key", body: {}, attempts: 8
  } });
  assert.equal((await f.worker.deliverOne()).status, "dead_letter");
});
test("rejects unapproved hosts and insecure endpoint schemes", async () => {
  for (const endpointUrl of ["http://hooks.example.test", "https://evil.example.test", "https://user:pass@hooks.example.test"]) {
    const f = fixture({ delivery: {
      id: "delivery-1", eventId: "event-1", eventType: "render.completed", tenantId: "tenant-1",
      endpointUrl, secretRef: "vault/key", body: {}, attempts: 1
    } });
    await assert.rejects(f.worker.deliverOne());
  }
});
test("dead-letters oversized event payload before delivery", async () => {
  const f = fixture({ delivery: {
    id: "delivery-1", eventId: "event-1", eventType: "render.completed", tenantId: "tenant-1",
    endpointUrl: "https://hooks.example.test", secretRef: "vault/key", body: "x".repeat(256 * 1024 + 1), attempts: 1
  } });
  assert.equal((await f.worker.deliverOne()).status, "dead_letter");
  assert.equal(f.calls.some(x => x[0] === "post"), false);
});
test("invalid event names are dead-lettered", async () => {
  const f = fixture({ delivery: {
    id: "delivery-1", eventId: "event-1", eventType: "../bad", tenantId: "tenant-1",
    endpointUrl: "https://hooks.example.test", secretRef: "vault/key", body: {}, attempts: 1
  } });
  assert.equal((await f.worker.deliverOne()).reason, "INVALID_EVENT_TYPE");
});
test("transport errors schedule retries and dead-letter when attempts are exhausted", async () => {
  const f = fixture({ transportError: new Error("network timeout") });
  assert.equal((await f.worker.deliverOne()).status, "retry");
  const exhausted = fixture({ transportError: new Error("network timeout"), delivery: {
    id: "delivery-1", eventId: "event-1", eventType: "render.completed", tenantId: "tenant-1",
    endpointUrl: "https://hooks.example.test", secretRef: "vault/key", body: {}, attempts: 8
  } });
  assert.equal((await exhausted.worker.deliverOne()).status, "dead_letter");
});
test("requires complete adapters and explicit host allowlist", () => {
  assert.throws(() => createRenderWebhookDeliveryWorker(), /adapter is incomplete/);
  const f = fixture();
  assert.throws(() => createRenderWebhookDeliveryWorker({
    repository: { claim() {}, markDelivered() {}, scheduleRetry() {}, markDeadLetter() {} },
    transport: { post() {} }, secretResolver() {}, allowedHosts: []
  }), /allowlist/);
});
