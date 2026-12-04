import test from "node:test";
import assert from "node:assert/strict";
import { createPostgresRenderWebhookRepository } from "../prototype/postgres-render-webhook-repository.mjs";

function harness(responses = []) {
  const calls = [];
  let index = 0;
  let released = 0;
  const client = {
    async query(sql, values = []) {
      calls.push({ sql: String(sql), values });
      const trimmed = String(sql).trim();
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(trimmed) || String(sql).includes("set_config('app.tenant_id'")) return { rows: [], rowCount: 0 };
      const current = index++;
      return responses[current] ?? { rows: [], rowCount: 0 };
    },
    release() { released += 1; }
  };
  return { pool: { async connect() { return client; } }, calls, get released() { return released; } };
}
const row = {
  id: "delivery-1", tenant_id: "tenant-1", endpoint_id: "endpoint-1", event_id: "event-1",
  event_type: "render.completed", endpoint_url: "https://hooks.example.test",
  secret_ref: "vault/webhook", body: { jobId: "job-1" }, status: "queued", attempts: "1",
  available_at: "2026-12-04T10:00:00Z", lease_until: null
};
test("repository requires a connect-capable PostgreSQL pool and valid tenant", () => {
  assert.throws(() => createPostgresRenderWebhookRepository(), /pool/);
  assert.throws(() => createPostgresRenderWebhookRepository({ pool: { query() {} }, tenantId: "tenant-1" }), /pool/);
  assert.throws(() => createPostgresRenderWebhookRepository({ pool: { connect() {} }, tenantId: "../tenant" }), /Tenant id/);
});
test("enqueue uses tenant context, JSON parameter and idempotent event uniqueness", async () => {
  const h = harness([{ rows: [row], rowCount: 1 }]);
  const repository = createPostgresRenderWebhookRepository({ pool: h.pool, tenantId: "tenant-1", clock: () => 1800000000000 });
  const result = await repository.enqueue({
    id: "delivery-1", endpointId: "endpoint-1", eventId: "event-1",
    eventType: "render.completed", endpointUrl: "https://hooks.example.test",
    secretRef: "vault/webhook", body: { jobId: "job-1" }
  });
  assert.equal(result.status, "queued");
  assert.deepEqual(h.calls[0].sql.trim(), "BEGIN");
  assert.match(h.calls[1].sql, /set_config\('app.tenant_id'/);
  assert.match(h.calls[2].sql, /ON CONFLICT \(tenant_id,endpoint_id,event_id\) DO NOTHING/);
  assert.equal(h.calls[2].values[0], "tenant-1");
  assert.equal(h.released, 1);
});
test("enqueue resolves duplicate idempotency key to existing row", async () => {
  const h = harness([{ rows: [], rowCount: 0 }, { rows: [row], rowCount: 1 }]);
  const repository = createPostgresRenderWebhookRepository({ pool: h.pool, tenantId: "tenant-1" });
  const result = await repository.enqueue({
    id: "delivery-2", endpointId: "endpoint-1", eventId: "event-1",
    eventType: "render.completed", endpointUrl: "https://hooks.example.test",
    secretRef: "vault/webhook", body: { jobId: "job-1" }
  });
  assert.equal(result.id, "delivery-1");
  assert.match(h.calls[3].sql, /WHERE tenant_id = \$1 AND endpoint_id = \$2 AND event_id = \$3/);
});
test("enqueue validates event types, body object and body size", async () => {
  const h = harness();
  const repository = createPostgresRenderWebhookRepository({ pool: h.pool, tenantId: "tenant-1" });
  const base = { id: "delivery-1", endpointId: "endpoint-1", eventId: "event-1", eventType: "render.completed", endpointUrl: "https://hooks.example.test", secretRef: "vault/key", body: {} };
  await assert.rejects(repository.enqueue({ ...base, eventType: "../bad" }));
  await assert.rejects(repository.enqueue({ ...base, body: [] }));
  await assert.rejects(repository.enqueue({ ...base, body: { huge: "x".repeat(256 * 1024) } }));
  assert.equal(h.calls.length, 0);
});
test("claim uses SKIP LOCKED and a bounded lease", async () => {
  const h = harness([{ rows: [row], rowCount: 1 }]);
  const repository = createPostgresRenderWebhookRepository({ pool: h.pool, tenantId: "tenant-1", clock: () => 1800000000000 });
  const result = await repository.claim();
  assert.equal(result.id, "delivery-1");
  assert.match(h.calls[2].sql, /FOR UPDATE SKIP LOCKED/);
  assert.match(h.calls[2].sql, /status = 'delivering'/);
  assert.equal(h.calls[2].values[0], "tenant-1");
});
test("claim returns null when queue is empty", async () => {
  const h = harness([{ rows: [], rowCount: 0 }]);
  const repository = createPostgresRenderWebhookRepository({ pool: h.pool, tenantId: "tenant-1" });
  assert.equal(await repository.claim(), null);
});
test("markDelivered only accepts 2xx and transitions an active delivery", async () => {
  const h = harness([{ rows: [{ id: "delivery-1" }], rowCount: 1 }]);
  const repository = createPostgresRenderWebhookRepository({ pool: h.pool, tenantId: "tenant-1" });
  assert.equal(await repository.markDelivered({ deliveryId: "delivery-1", deliveredAt: "2026-12-04T10:00:00Z", responseStatus: 204 }), true);
  assert.match(h.calls[2].sql, /status = 'delivered'/);
  await assert.rejects(repository.markDelivered({ deliveryId: "delivery-1", deliveredAt: "2026-12-04", responseStatus: 500 }));
});
test("scheduleRetry clears lease and persists a bounded reason code", async () => {
  const h = harness([{ rows: [{ id: "delivery-1" }], rowCount: 1 }]);
  const repository = createPostgresRenderWebhookRepository({ pool: h.pool, tenantId: "tenant-1" });
  assert.equal(await repository.scheduleRetry({ deliveryId: "delivery-1", responseStatus: 503, reason: "REMOTE RETRY" }), true);
  assert.match(h.calls[2].sql, /status = 'queued'/);
  assert.match(h.calls[2].sql, /interval '30 seconds'/);
  assert.equal(h.calls[2].values[3], "REMOTE_RETRY");
});
test("markDeadLetter is idempotent and tenant scoped", async () => {
  const h = harness([{ rows: [], rowCount: 0 }]);
  const repository = createPostgresRenderWebhookRepository({ pool: h.pool, tenantId: "tenant-1" });
  assert.equal(await repository.markDeadLetter({ deliveryId: "delivery-1", reason: "ATTEMPTS_EXHAUSTED" }), false);
  assert.match(h.calls[2].sql, /status = 'dead_letter'/);
  assert.equal(h.calls[2].values[0], "tenant-1");
});
test("repository rolls back and releases client on database errors", async () => {
  const h = harness();
  h.pool.connect = async () => ({
    async query(sql) { if (String(sql).trim() === "COMMIT") throw new Error("commit failure"); return { rows: [], rowCount: 0 }; },
    release() { h.calls.push({ sql: "RELEASE", values: [] }); }
  });
  const repository = createPostgresRenderWebhookRepository({ pool: h.pool, tenantId: "tenant-1" });
  await assert.rejects(repository.markDeadLetter({ deliveryId: "delivery-1", reason: "failed" }), /commit failure/);
  assert.equal(h.calls.some(x => x.sql === "RELEASE"), true);
});
