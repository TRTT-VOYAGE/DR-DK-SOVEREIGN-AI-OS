import test from "node:test";
import assert from "node:assert/strict";
import { createPostgresRenderJobQueue, PostgresRenderJobError } from "../prototype/postgres-render-job-queue.mjs";

const stamp = "2026-12-03T12:00:00.000Z";
function row(overrides = {}) {
  return {
    id: "job-1", tenant_id: "tenant-a", project_id: "project-a",
    idempotency_key: "request-1", status: "queued", progress: 0,
    attempts: 0, version: 1, payload: { format: "mp4" },
    output_key: null, error_message: null, worker_id: null,
    lease_until: null, available_at: stamp, created_at: stamp, updated_at: stamp,
    ...overrides
  };
}
function harness(responses = []) {
  const calls = [];
  let released = 0;
  let index = 0;
  const client = {
    async query(sql, values = []) {
      calls.push({ sql: String(sql), values });
      if (String(sql).trim() === "BEGIN" || String(sql).trim() === "COMMIT" ||
          String(sql).trim() === "ROLLBACK" ||
          String(sql).includes("set_config('app.tenant_id'")) return { rows: [] };
      const response = responses[index++] ?? { rows: [] };
      if (response instanceof Error) throw response;
      return response;
    },
    release() { released++; }
  };
  const pool = { async connect() { return client; } };
  return { pool, calls, get released() { return released; } };
}
function queueFor(h, overrides = {}) {
  return createPostgresRenderJobQueue({
    pool: h.pool, tenantId: "tenant-a", clock: () => Date.parse(stamp), ...overrides
  });
}
function sqlOf(h) { return h.calls.map(call => call.sql).join("\n"); }

test("factory requires a pool and validates the verified tenant context", () => {
  assert.throws(() => createPostgresRenderJobQueue(), /pool/);
  const h = harness();
  assert.throws(() => createPostgresRenderJobQueue({ pool: h.pool, tenantId: "../other" }), /Tenant id/);
  assert.throws(() => createPostgresRenderJobQueue({ pool: h.pool, tenantId: "tenant-a", leaseMs: 1 }), /leaseMs/);
  assert.throws(() => createPostgresRenderJobQueue({ pool: h.pool, tenantId: "tenant-a", maxAttempts: 99 }), /maxAttempts/);
});

test("every operation starts a transaction, installs tenant-local context and releases the client", async () => {
  const h = harness([{ rows: [row()] }]);
  await queueFor(h).get("job-1");
  assert.equal(h.calls[0].sql.trim(), "BEGIN");
  assert.match(h.calls[1].sql, /set_config\('app\.tenant_id', \$1, true\)/);
  assert.deepEqual(h.calls[1].values, ["tenant-a"]);
  assert.match(h.calls[2].sql, /tenant_id = \$1 AND id = \$2/);
  assert.equal(h.calls.at(-1).sql.trim(), "COMMIT");
  assert.equal(h.released, 1);
});

test("get is tenant scoped and returns null for an absent job", async () => {
  const h = harness([{ rows: [] }]);
  assert.equal(await queueFor(h).get("job-404"), null);
  assert.deepEqual(h.calls[2].values, ["tenant-a", "job-404"]);
  assert.equal(h.released, 1);
});

test("enqueue inserts parameterized JSON and returns normalized durable job", async () => {
  const h = harness([{ rows: [row()] }]);
  const result = await queueFor(h).enqueue({
    id: "job-1", projectId: "project-a", idempotencyKey: "request-1",
    payload: { format: "mp4" }
  });
  assert.equal(result.tenantId, "tenant-a");
  assert.equal(result.status, "queued");
  assert.deepEqual(result.payload, { format: "mp4" });
  const call = h.calls[2];
  assert.match(call.sql, /INSERT INTO video_studio_render_jobs/);
  assert.match(call.sql, /ON CONFLICT \(tenant_id, idempotency_key\) DO NOTHING/);
  assert.equal(call.values[1], "tenant-a");
  assert.equal(call.values[4], JSON.stringify({ format: "mp4" }));
  assert.equal(h.released, 1);
});

test("enqueue resolves duplicate idempotency keys without creating another job", async () => {
  const h = harness([{ rows: [] }, { rows: [row({ id: "original-job" })] }]);
  const result = await queueFor(h).enqueue({
    id: "retry-job", projectId: "project-a", idempotencyKey: "request-1"
  });
  assert.equal(result.id, "original-job");
  assert.equal(h.calls.length, 5);
  assert.match(h.calls[3].sql, /idempotency_key = \$2/);
});

test("enqueue rejects reuse of an idempotency key across projects", async () => {
  const h = harness([{ rows: [] }, { rows: [row({ project_id: "project-b" })] }]);
  await assert.rejects(queueFor(h).enqueue({
    id: "job-2", projectId: "project-a", idempotencyKey: "request-1"
  }), error => error instanceof PostgresRenderJobError && error.code === "IDEMPOTENCY_SCOPE_CONFLICT");
});

test("enqueue validates identifiers and bounds serialized payload size", async () => {
  const h = harness();
  const q = queueFor(h);
  await assert.rejects(q.enqueue({ id: "../bad", projectId: "p", idempotencyKey: "k" }), /Job id/);
  await assert.rejects(q.enqueue({ id: "j", projectId: "p", idempotencyKey: "k", payload: [] }), /JSON object/);
  await assert.rejects(q.enqueue({ id: "j", projectId: "p", idempotencyKey: "k", payload: { huge: "x".repeat(300000) } }), /exceeds/);
  assert.equal(h.calls.length, 0);
});

test("list enforces tenant, project, status, cursor and bounded page size", async () => {
  const h = harness([{ rows: [row()] }]);
  const result = await queueFor(h).list({
    projectId: "project-a", status: "queued", before: stamp, limit: 25
  });
  assert.equal(result.length, 1);
  const call = h.calls[2];
  assert.match(call.sql, /tenant_id = \$1/);
  assert.match(call.sql, /project_id = \$2/);
  assert.match(call.sql, /status = \$3/);
  assert.match(call.sql, /created_at < \$4/);
  assert.deepEqual(call.values, ["tenant-a", "project-a", "queued", stamp, 25]);
  await assert.rejects(queueFor(h).list({ limit: 9999 }), /maximum page size/);
  await assert.rejects(queueFor(h).list({ status: "unknown" }), /Unknown/);
});

test("claim uses SKIP LOCKED, tenant filter, attempt ceiling and a bounded lease", async () => {
  const running = row({
    status: "running", worker_id: "worker-a", attempts: 1,
    lease_until: "2026-12-03T12:02:00.000Z", version: 2
  });
  const h = harness([{ rows: [running] }]);
  const result = await queueFor(h).claim("worker-a");
  assert.equal(result.status, "running");
  const call = h.calls[2];
  assert.match(call.sql, /FOR UPDATE SKIP LOCKED/);
  assert.match(call.sql, /attempts < \$2/);
  assert.deepEqual(call.values.slice(0, 4), ["tenant-a", 5, stamp, "worker-a"]);
  assert.equal(call.values[4], "2026-12-03T12:02:00.000Z");
});

test("claim returns null when no eligible row is returned", async () => {
  const h = harness([{ rows: [] }]);
  assert.equal(await queueFor(h).claim("worker-a"), null);
});

test("heartbeat requires monotonic progress within 0..99 and a live owner lease", async () => {
  const h = harness([{ rows: [row({ status: "running", worker_id: "worker-a", progress: 40, attempts: 1, lease_until: "2026-12-03T12:02:00Z", version: 2 })] }]);
  const q = queueFor(h);
  const result = await q.heartbeat("job-1", "worker-a", 50);
  assert.equal(result.progress, 40); // fixture is intentionally returned unchanged
  assert.match(h.calls[2].sql, /worker_id = \$3 AND lease_until > \$6 AND progress <= \$4/);
  await assert.rejects(q.heartbeat("job-1", "worker-a", 100), /0 to 99/);
  await assert.rejects(q.heartbeat("job-1", "worker-a", -1), /0 to 99/);
});

test("heartbeat fails closed when the lease update matches no row", async () => {
  const h = harness([{ rows: [] }]);
  await assert.rejects(queueFor(h).heartbeat("job-1", "worker-a", 1),
    error => error instanceof PostgresRenderJobError && error.code === "LEASE_LOST");
});

test("complete requires a safe relative output key and an active lease", async () => {
  const h = harness([{ rows: [row({
    status: "succeeded", progress: 100, output_key: "tenant-a/project-a/out.mp4",
    attempts: 1, version: 2
  })] }]);
  const result = await queueFor(h).complete("job-1", "worker-a", "tenant-a/project-a/out.mp4");
  assert.equal(result.status, "succeeded");
  assert.match(h.calls[2].sql, /status = 'succeeded'/);
  await assert.rejects(queueFor(h).complete("job-1", "worker-a", "../out.mp4"), /Unsafe/);
});

test("complete rejects stale workers when no row matches the lease predicate", async () => {
  const h = harness([{ rows: [] }]);
  await assert.rejects(queueFor(h).complete("job-1", "worker-a", "tenant-a/p/out.mp4"),
    error => error.code === "LEASE_LOST");
});

test("fail locks the owned job and schedules bounded exponential retry", async () => {
  const h = harness([
    { rows: [row({ status: "running", worker_id: "worker-a", attempts: 2, version: 3, lease_until: "2026-12-03T12:02:00Z" })] },
    { rows: [row({ status: "queued", attempts: 2, version: 4, error_message: "encoder crashed" })] }
  ]);
  const result = await queueFor(h).fail("job-1", "worker-a", new Error("encoder crashed\nsecret"));
  assert.equal(result.status, "queued");
  assert.match(h.calls[2].sql, /FOR UPDATE/);
  assert.match(h.calls[3].sql, /version = \$3/);
  assert.equal(h.calls[3].values[5], "encoder crashed secret");
});

test("fail marks the last allowed attempt terminal", async () => {
  const h = harness([
    { rows: [row({ status: "running", worker_id: "worker-a", attempts: 5, version: 6, lease_until: "2026-12-03T12:02:00Z" })] },
    { rows: [row({ status: "failed", attempts: 5, version: 7 })] }
  ]);
  const result = await queueFor(h).fail("job-1", "worker-a", "fatal");
  assert.equal(result.status, "failed");
  assert.match(h.calls[3].sql, /SET status = \$4/);
  assert.equal(h.calls[3].values[3], "failed");
});

test("fail rejects an expired or foreign worker lease", async () => {
  const h = harness([{ rows: [] }]);
  await assert.rejects(queueFor(h).fail("job-1", "worker-b", "bad"),
    error => error.code === "LEASE_LOST");
});

test("cancel updates only queued or running work and returns an existing terminal job", async () => {
  const h = harness([
    { rows: [row({ status: "cancelled", version: 2 })] }
  ]);
  const result = await queueFor(h).cancel("job-1");
  assert.equal(result.status, "cancelled");
  assert.match(h.calls[2].sql, /status IN \('queued','running'\)/);

  const terminal = harness([{ rows: [] }, { rows: [row({ status: "succeeded", progress: 100, output_key: "t/p/out.mp4" })] }]);
  assert.equal((await queueFor(terminal).cancel("job-1")).status, "succeeded");
});

test("cancel does not disclose a job outside the tenant boundary", async () => {
  const h = harness([{ rows: [] }, { rows: [] }]);
  assert.equal(await queueFor(h).cancel("foreign-job"), null);
  assert.match(h.calls[3].sql, /tenant_id = \$1 AND id = \$2/);
});

test("expired lease recovery is tenant-scoped, bounded and attempt-aware", async () => {
  const h = harness([{ rows: [row({ status: "queued", attempts: 1, version: 3 })] }]);
  const recovered = await queueFor(h).recoverExpiredLeases();
  assert.equal(recovered.length, 1);
  assert.match(h.calls[2].sql, /FOR UPDATE SKIP LOCKED/);
  assert.match(h.calls[2].sql, /LIMIT 200/);
  assert.match(h.calls[2].sql, /attempts >= \$3/);
});

test("transaction rollback is attempted and the client is always released on query failure", async () => {
  const h = harness([new Error("database unavailable")]);
  await assert.rejects(queueFor(h).get("job-1"), /database unavailable/);
  assert.equal(h.calls.at(-1).sql.trim(), "ROLLBACK");
  assert.equal(h.released, 1);
});

test("normalization rejects corrupt persisted status and version", async () => {
  const bad = harness([{ rows: [row({ status: "unknown" })] }]);
  await assert.rejects(queueFor(bad).get("job-1"), /invalid render job/);
  const version = harness([{ rows: [row({ version: 0 })] }]);
  await assert.rejects(queueFor(version).get("job-1"), /invalid render job/);
});
