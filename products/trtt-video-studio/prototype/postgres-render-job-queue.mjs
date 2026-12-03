/**
 * Tenant-scoped PostgreSQL render-job queue.
 *
 * The tenantId supplied to this factory MUST come from a verified server-side
 * principal. Never pass a browser-provided tenant identifier here.
 *
 * Every operation owns a transaction and installs transaction-local tenant
 * context for forced RLS. Explicit tenant predicates are retained as a second
 * isolation boundary. No driver, credentials, network or cloud provider is
 * bundled by this module.
 */
export const POSTGRES_RENDER_JOB_LIMITS = Object.freeze({
  id: 128,
  projectId: 128,
  idempotencyKey: 200,
  workerId: 128,
  error: 1000,
  pageSize: 200,
  attempts: 5,
  leaseMs: 120000,
  maxLeaseMs: 3600000,
  payloadBytes: 262144,
  retryBaseMs: 1000,
  retryMaxMs: 300000
});

const STATES = new Set(["queued", "running", "succeeded", "failed", "cancelled"]);
const TERMINAL = new Set(["succeeded", "failed", "cancelled"]);
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const clone = value => structuredClone(value);

function requiredString(value, label, max) {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new TypeError(label + " is invalid.");
  }
  return value.trim();
}

function validTenant(value) {
  return requiredString(value, "Tenant id", 128).match(IDENTIFIER)
    ? value.trim()
    : (() => { throw new TypeError("Tenant id is invalid."); })();
}

function validDate(value, label) {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) throw new TypeError(label + " must be an ISO timestamp.");
  return new Date(time).toISOString();
}

function boundedPayload(value) {
  if (value === undefined) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("Render payload must be a JSON object.");
  }
  const encoded = JSON.stringify(value);
  if (Buffer.byteLength(encoded, "utf8") > POSTGRES_RENDER_JOB_LIMITS.payloadBytes) {
    throw new RangeError("Render payload exceeds the configured limit.");
  }
  return JSON.parse(encoded);
}

function normalizeJob(row) {
  if (!row) return null;
  const job = {
    id: row.id,
    tenantId: row.tenant_id,
    projectId: row.project_id,
    idempotencyKey: row.idempotency_key,
    status: row.status,
    progress: Number(row.progress),
    attempts: Number(row.attempts),
    version: Number(row.version),
    payload: typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload,
    outputKey: row.output_key ?? null,
    error: row.error_message ?? null,
    workerId: row.worker_id ?? null,
    leaseUntil: row.lease_until ? new Date(row.lease_until).toISOString() : null,
    availableAt: new Date(row.available_at).toISOString(),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString()
  };
  if (!STATES.has(job.status) || !Number.isSafeInteger(job.version) || job.version < 1) {
    throw new Error("Database returned an invalid render job record.");
  }
  return Object.freeze(job);
}

const SELECT_COLUMNS = `
  id, tenant_id, project_id, idempotency_key, status, progress, attempts,
  version, payload, output_key, error_message, worker_id, lease_until,
  available_at, created_at, updated_at
`;

export class PostgresRenderJobError extends Error {
  constructor(message, code = "RENDER_JOB_ERROR", options = {}) {
    super(message, options);
    this.name = "PostgresRenderJobError";
    this.code = code;
  }
}

async function withTenantTransaction(pool, tenantId, work) {
  const client = await pool.connect();
  let began = false;
  try {
    await client.query("BEGIN");
    began = true;
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
    const result = await work(client);
    await client.query("COMMIT");
    began = false;
    return result;
  } catch (error) {
    if (began) {
      try { await client.query("ROLLBACK"); } catch { /* preserve original failure */ }
    }
    throw error;
  } finally {
    client.release();
  }
}

function ensurePool(pool) {
  if (!pool || typeof pool.connect !== "function") {
    throw new TypeError("A PostgreSQL-compatible pool is required.");
  }
}

export function createPostgresRenderJobQueue({
  pool,
  tenantId,
  clock = () => Date.now(),
  leaseMs = POSTGRES_RENDER_JOB_LIMITS.leaseMs,
  maxAttempts = POSTGRES_RENDER_JOB_LIMITS.attempts
} = {}) {
  ensurePool(pool);
  const tenant = validTenant(tenantId);
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  if (!Number.isSafeInteger(leaseMs) || leaseMs < 1000 || leaseMs > POSTGRES_RENDER_JOB_LIMITS.maxLeaseMs) {
    throw new RangeError("leaseMs is outside the allowed range.");
  }
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 20) {
    throw new RangeError("maxAttempts must be between 1 and 20.");
  }

  const now = () => new Date(clock()).toISOString();
  const id = value => { const result = requiredString(value, "Job id", POSTGRES_RENDER_JOB_LIMITS.id); if (!IDENTIFIER.test(result)) throw new TypeError("Job id is invalid."); return result; };
  const worker = value => requiredString(value, "Worker id", POSTGRES_RENDER_JOB_LIMITS.workerId);

  async function get(jobId) {
    return withTenantTransaction(pool, tenant, async client => {
      const result = await client.query(
        `SELECT ${SELECT_COLUMNS} FROM video_studio_render_jobs
         WHERE tenant_id = $1 AND id = $2`,
        [tenant, id(jobId)]
      );
      return normalizeJob(result.rows[0]);
    });
  }

  async function list({ projectId, status, limit = POSTGRES_RENDER_JOB_LIMITS.pageSize, before } = {}) {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > POSTGRES_RENDER_JOB_LIMITS.pageSize) {
      throw new RangeError("limit must be between 1 and the maximum page size.");
    }
    const clauses = ["tenant_id = $1"];
    const values = [tenant];
    if (projectId !== undefined) {
      values.push(requiredString(projectId, "Project id", POSTGRES_RENDER_JOB_LIMITS.projectId));
      clauses.push("project_id = $" + values.length);
    }
    if (status !== undefined) {
      if (!STATES.has(status)) throw new TypeError("Unknown render-job status.");
      values.push(status);
      clauses.push("status = $" + values.length);
    }
    if (before !== undefined) {
      values.push(validDate(before, "before"));
      clauses.push("created_at < $" + values.length);
    }
    values.push(limit);
    return withTenantTransaction(pool, tenant, async client => {
      const result = await client.query(
        `SELECT ${SELECT_COLUMNS} FROM video_studio_render_jobs
         WHERE ${clauses.join(" AND ")}
         ORDER BY created_at DESC, id DESC LIMIT $${values.length}`,
        values
      );
      return result.rows.map(normalizeJob);
    });
  }

  async function enqueue(input) {
    const jobId = id(input?.id);
    const projectId = requiredString(input?.projectId, "Project id", POSTGRES_RENDER_JOB_LIMITS.projectId);\n    if (!IDENTIFIER.test(projectId)) throw new TypeError("Project id is invalid.");
    const idempotencyKey = requiredString(input?.idempotencyKey, "Idempotency key", POSTGRES_RENDER_JOB_LIMITS.idempotencyKey);
    const payload = boundedPayload(input?.payload);
    const stamp = now();
    return withTenantTransaction(pool, tenant, async client => {
      const inserted = await client.query(
        `INSERT INTO video_studio_render_jobs
          (id, tenant_id, project_id, idempotency_key, status, progress,
           attempts, version, payload, available_at, created_at, updated_at)
         VALUES ($1,$2,$3,$4,'queued',0,0,1,$5::jsonb,$6,$6,$6)
         ON CONFLICT (tenant_id, idempotency_key) DO NOTHING
         RETURNING ${SELECT_COLUMNS}`,
        [jobId, tenant, projectId, idempotencyKey, JSON.stringify(payload), stamp]
      );
      if (inserted.rows[0]) return normalizeJob(inserted.rows[0]);
      const existing = await client.query(
        `SELECT ${SELECT_COLUMNS} FROM video_studio_render_jobs
         WHERE tenant_id = $1 AND idempotency_key = $2`,
        [tenant, idempotencyKey]
      );
      if (!existing.rows[0]) throw new PostgresRenderJobError("Idempotency conflict could not be resolved.", "IDEMPOTENCY_CONFLICT");
      const job = normalizeJob(existing.rows[0]);
      if (job.projectId !== projectId) {
        throw new PostgresRenderJobError("Idempotency key is already bound to another project.", "IDEMPOTENCY_SCOPE_CONFLICT");
      }
      return job;
    });
  }

  async function claim(workerId) {
    const workerIdValue = worker(workerId);
    const stamp = now();
    const leaseUntil = new Date(clock() + leaseMs).toISOString();
    return withTenantTransaction(pool, tenant, async client => {
      const result = await client.query(
        `WITH candidate AS (
           SELECT id FROM video_studio_render_jobs
           WHERE tenant_id = $1 AND attempts < $2 AND available_at <= $3
             AND (status = 'queued' OR (status = 'running' AND lease_until <= $3))
           ORDER BY available_at ASC, created_at ASC, id ASC
           FOR UPDATE SKIP LOCKED
           LIMIT 1
         )
         UPDATE video_studio_render_jobs AS job
         SET status = 'running', worker_id = $4, lease_until = $5,
             attempts = job.attempts + 1, version = job.version + 1,
             error_message = NULL, updated_at = $3
         FROM candidate
         WHERE job.tenant_id = $1 AND job.id = candidate.id
         RETURNING ${SELECT_COLUMNS}`,
        [tenant, maxAttempts, stamp, workerIdValue, leaseUntil]
      );
      return normalizeJob(result.rows[0]);
    });
  }

  async function heartbeat(jobId, workerId, progress) {
    if (!Number.isInteger(progress) || progress < 0 || progress > 99) {
      throw new RangeError("Progress must be an integer from 0 to 99.");
    }
    const stamp = now();
    return withTenantTransaction(pool, tenant, async client => {
      const result = await client.query(
        `UPDATE video_studio_render_jobs
         SET progress = $4, lease_until = $5, version = version + 1, updated_at = $6
         WHERE tenant_id = $1 AND id = $2 AND status = 'running'
           AND worker_id = $3 AND lease_until > $6 AND progress <= $4
         RETURNING ${SELECT_COLUMNS}`,
        [tenant, id(jobId), worker(workerId), progress, new Date(clock() + leaseMs).toISOString(), stamp]
      );
      if (!result.rows[0]) throw new PostgresRenderJobError("Active worker lease required; progress cannot move backwards.", "LEASE_LOST");
      return normalizeJob(result.rows[0]);
    });
  }

  async function complete(jobId, workerId, outputKey) {
    const key = requiredString(outputKey, "Output key", 512);
    if (key.startsWith("/") || key.includes("\\") || key.split("/").some(part => !part || part === "." || part === "..")) {
      throw new TypeError("Unsafe output object key.");
    }
    const stamp = now();
    return withTenantTransaction(pool, tenant, async client => {
      const result = await client.query(
        `UPDATE video_studio_render_jobs
         SET status = 'succeeded', progress = 100, output_key = $4,
             worker_id = NULL, lease_until = NULL, error_message = NULL,
             version = version + 1, updated_at = $5
         WHERE tenant_id = $1 AND id = $2 AND status = 'running'
           AND worker_id = $3 AND lease_until > $5
         RETURNING ${SELECT_COLUMNS}`,
        [tenant, id(jobId), worker(workerId), key, stamp]
      );
      if (!result.rows[0]) throw new PostgresRenderJobError("Active worker lease required.", "LEASE_LOST");
      return normalizeJob(result.rows[0]);
    });
  }

  async function fail(jobId, workerId, error) {
    const stampMs = clock();
    const stamp = new Date(stampMs).toISOString();
    const safeError = String(error?.message ?? error ?? "Render failed").replace(/[\r\n\t]+/g, " ").slice(0, POSTGRES_RENDER_JOB_LIMITS.error);
    return withTenantTransaction(pool, tenant, async client => {
      const locked = await client.query(
        `SELECT ${SELECT_COLUMNS} FROM video_studio_render_jobs
         WHERE tenant_id = $1 AND id = $2 AND status = 'running'
           AND worker_id = $3 AND lease_until > $4
         FOR UPDATE`,
        [tenant, id(jobId), worker(workerId), stamp]
      );
      if (!locked.rows[0]) throw new PostgresRenderJobError("Active worker lease required.", "LEASE_LOST");
      const job = normalizeJob(locked.rows[0]);
      const retry = job.attempts < maxAttempts;
      const delay = Math.min(POSTGRES_RENDER_JOB_LIMITS.retryMaxMs,
        POSTGRES_RENDER_JOB_LIMITS.retryBaseMs * (2 ** Math.max(0, job.attempts - 1)));
      const result = await client.query(
        `UPDATE video_studio_render_jobs
         SET status = $4, available_at = $5, worker_id = NULL, lease_until = NULL,
             error_message = $6, version = version + 1, updated_at = $7
         WHERE tenant_id = $1 AND id = $2 AND version = $3
         RETURNING ${SELECT_COLUMNS}`,
        [tenant, job.id, job.version, retry ? "queued" : "failed",
          new Date(stampMs + (retry ? delay : 0)).toISOString(), safeError, stamp]
      );
      return normalizeJob(result.rows[0]);
    });
  }

  async function cancel(jobId) {
    const stamp = now();
    return withTenantTransaction(pool, tenant, async client => {
      const result = await client.query(
        `UPDATE video_studio_render_jobs
         SET status = 'cancelled', worker_id = NULL, lease_until = NULL,
             version = version + 1, updated_at = $3
         WHERE tenant_id = $1 AND id = $2 AND status IN ('queued','running')
         RETURNING ${SELECT_COLUMNS}`,
        [tenant, id(jobId), stamp]
      );
      if (result.rows[0]) return normalizeJob(result.rows[0]);
      const existing = await client.query(
        `SELECT ${SELECT_COLUMNS} FROM video_studio_render_jobs
         WHERE tenant_id = $1 AND id = $2`,
        [tenant, id(jobId)]
      );
      return normalizeJob(existing.rows[0]);
    });
  }

  async function recoverExpiredLeases() {
    const stamp = now();
    return withTenantTransaction(pool, tenant, async client => {
      const result = await client.query(
        `WITH expired AS (
           SELECT id, attempts FROM video_studio_render_jobs
           WHERE tenant_id = $1 AND status = 'running' AND lease_until <= $2
           ORDER BY lease_until ASC
           FOR UPDATE SKIP LOCKED
           LIMIT 200
         )
         UPDATE video_studio_render_jobs AS job
         SET status = CASE WHEN expired.attempts >= $3 THEN 'failed' ELSE 'queued' END,
             worker_id = NULL, lease_until = NULL, available_at = $2,
             error_message = CASE WHEN expired.attempts >= $3
               THEN 'Worker lease expired; attempt limit reached.'
               ELSE 'Worker lease expired; job re-queued.' END,
             version = job.version + 1, updated_at = $2
         FROM expired
         WHERE job.tenant_id = $1 AND job.id = expired.id
         RETURNING ${SELECT_COLUMNS}`,
        [tenant, stamp, maxAttempts]
      );
      return result.rows.map(normalizeJob);
    });
  }

  return Object.freeze({
    tenantId: tenant,
    enqueue,
    get,
    list,
    claim,
    heartbeat,
    complete,
    fail,
    cancel,
    recoverExpiredLeases
  });
}
