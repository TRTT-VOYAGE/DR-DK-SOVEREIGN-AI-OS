/**
 * Tenant-scoped PostgreSQL persistence for render webhook deliveries.
 *
 * Endpoint signing secrets are referenced by opaque secret-manager IDs only.
 * Delivery bodies are bounded JSON; claims use SKIP LOCKED and leases.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const EVENT = /^[a-z][a-z0-9_.-]{1,79}$/;
const STATES = new Set(["queued", "delivering", "delivered", "dead_letter"]);
const MAX_BODY_BYTES = 256 * 1024;
export class PostgresRenderWebhookError extends Error {
  constructor(message, code = "RENDER_WEBHOOK_REPOSITORY_ERROR") { super(message); this.name = "PostgresRenderWebhookError"; this.code = code; }
}
function required(value, label, max) { if (typeof value !== "string" || !value.trim() || value.length > max) throw new TypeError(label + " is invalid."); return value.trim(); }
function id(value, label) { const result = required(value, label, 128); if (!ID.test(result)) throw new TypeError(label + " is invalid."); return result; }
function jsonBody(value) {
  const encoded = JSON.stringify(value);
  if (typeof encoded !== "string" || Buffer.byteLength(encoded, "utf8") > MAX_BODY_BYTES) throw new RangeError("Webhook JSON body exceeds 256 KiB.");
  const parsed = JSON.parse(encoded);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new TypeError("Webhook body must be a JSON object.");
  return parsed;
}
function normalize(row) {
  if (!row) return null;
  const result = {
    id: row.id, tenantId: row.tenant_id, endpointId: row.endpoint_id,
    eventId: row.event_id, eventType: row.event_type, endpointUrl: row.endpoint_url,
    secretRef: row.secret_ref, body: typeof row.body === "string" ? JSON.parse(row.body) : row.body,
    status: row.status, attempts: Number(row.attempts), availableAt: new Date(row.available_at).toISOString(),
    leaseUntil: row.lease_until ? new Date(row.lease_until).toISOString() : null
  };
  if (!STATES.has(result.status) || !Number.isSafeInteger(result.attempts) || result.attempts < 0) throw new PostgresRenderWebhookError("Database returned an invalid webhook delivery row.", "CORRUPT_DELIVERY");
  return Object.freeze(result);
}
async function transaction(pool, tenantId, work) {
  const client = await pool.connect();
  let active = false;
  try {
    await client.query("BEGIN"); active = true;
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
    const result = await work(client);
    await client.query("COMMIT"); active = false;
    return result;
  } catch (error) {
    if (active) { try { await client.query("ROLLBACK"); } catch { /* preserve original */ } }
    throw error;
  } finally { client.release(); }
}
export function createPostgresRenderWebhookRepository({ pool, tenantId, clock = () => Date.now(), leaseMs = 30000 } = {}) {
  if (!pool || typeof pool.connect !== "function") throw new TypeError("PostgreSQL pool is required.");
  const tenant = id(tenantId, "Tenant id");
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  if (!Number.isSafeInteger(leaseMs) || leaseMs < 1000 || leaseMs > 300000) throw new RangeError("Webhook lease duration is invalid.");
  const columns = "id, tenant_id, endpoint_id, event_id, event_type, endpoint_url, secret_ref, body, status, attempts, available_at, lease_until";
  async function enqueue(input) {
    const deliveryId = id(input?.id, "Delivery id");
    const endpointId = id(input?.endpointId, "Endpoint id");
    const eventId = id(input?.eventId, "Event id");
    if (typeof input.eventType !== "string" || !EVENT.test(input.eventType)) throw new TypeError("Webhook event type is invalid.");
    const endpointUrl = required(input.endpointUrl, "Endpoint URL", 2048);
    const secretRef = required(input.secretRef, "Secret reference", 256);
    const body = jsonBody(input.body);
    const now = new Date(clock()).toISOString();
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "INSERT INTO video_studio_webhook_deliveries (tenant_id,id,endpoint_id,event_id,event_type,endpoint_url,secret_ref,body,status,attempts,available_at,created_at,updated_at) " +
        "VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,'queued',0,$9,$9,$9) ON CONFLICT (tenant_id,endpoint_id,event_id) DO NOTHING RETURNING " + columns,
        [tenant,deliveryId,endpointId,eventId,input.eventType,endpointUrl,secretRef,JSON.stringify(body),now]
      );
      if (result.rows[0]) return normalize(result.rows[0]);
      const existing = await client.query(
        "SELECT " + columns + " FROM video_studio_webhook_deliveries WHERE tenant_id = $1 AND endpoint_id = $2 AND event_id = $3",
        [tenant,endpointId,eventId]
      );
      return normalize(existing.rows[0]);
    });
  }
  async function claim({ now = new Date(clock()).toISOString() } = {}) {
    const stamp = new Date(now).toISOString();
    const leaseUntil = new Date(Date.parse(stamp) + leaseMs).toISOString();
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "WITH candidate AS (SELECT id FROM video_studio_webhook_deliveries WHERE tenant_id = $1 AND available_at <= $2 AND (status = 'queued' OR (status = 'delivering' AND lease_until <= $2)) ORDER BY available_at,id FOR UPDATE SKIP LOCKED LIMIT 1) " +
        "UPDATE video_studio_webhook_deliveries AS delivery SET status = 'delivering', attempts = delivery.attempts + 1, lease_until = $3, updated_at = $2 FROM candidate " +
        "WHERE delivery.tenant_id = $1 AND delivery.id = candidate.id RETURNING " + columns,
        [tenant,stamp,leaseUntil]
      );
      return normalize(result.rows[0]);
    });
  }
  async function markDelivered({ deliveryId, deliveredAt, responseStatus }) {
    const stamp = new Date(deliveredAt).toISOString();
    if (!Number.isInteger(responseStatus) || responseStatus < 200 || responseStatus > 299) throw new TypeError("Successful response status is required.");
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "UPDATE video_studio_webhook_deliveries SET status = 'delivered', delivered_at = $3, response_status = $4, lease_until = NULL, updated_at = $3 " +
        "WHERE tenant_id = $1 AND id = $2 AND status = 'delivering' RETURNING id",
        [tenant,id(deliveryId,"Delivery id"),stamp,responseStatus]
      );
      return result.rowCount === 1;
    });
  }
  async function scheduleRetry({ deliveryId, responseStatus = null, reason }) {
    const safeReason = required(reason, "Retry reason", 80).replace(/[^A-Za-z0-9_.-]/g, "_");
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "UPDATE video_studio_webhook_deliveries SET status = 'queued', available_at = clock_timestamp() + interval '30 seconds', lease_until = NULL, response_status = $3, last_error_code = $4, updated_at = clock_timestamp() " +
        "WHERE tenant_id = $1 AND id = $2 AND status = 'delivering' RETURNING id",
        [tenant,id(deliveryId,"Delivery id"),responseStatus,safeReason]
      );
      return result.rowCount === 1;
    });
  }
  async function markDeadLetter({ deliveryId, reason, responseStatus = null }) {
    const safeReason = required(reason, "Dead-letter reason", 80).replace(/[^A-Za-z0-9_.-]/g, "_");
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "UPDATE video_studio_webhook_deliveries SET status = 'dead_letter', lease_until = NULL, response_status = $3, last_error_code = $4, updated_at = clock_timestamp() " +
        "WHERE tenant_id = $1 AND id = $2 AND status IN ('queued','delivering') RETURNING id",
        [tenant,id(deliveryId,"Delivery id"),responseStatus,safeReason]
      );
      return result.rowCount === 1;
    });
  }
  return Object.freeze({ tenantId: tenant, enqueue, claim, markDelivered, scheduleRetry, markDeadLetter });
}
