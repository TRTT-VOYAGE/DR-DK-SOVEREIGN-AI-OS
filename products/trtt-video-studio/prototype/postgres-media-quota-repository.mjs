/**
 * Tenant-scoped PostgreSQL media quota ledger.
 *
 * Quota rows are provisioned by trusted operations. Every mutation locks the
 * tenant quota row before its reservation row so concurrent reservations,
 * commits and releases serialize without lost updates.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const STATES = new Set(["reserved", "committed", "released"]);

export class PostgresMediaQuotaError extends Error {
  constructor(message, code = "MEDIA_QUOTA_ERROR") {
    super(message);
    this.name = "PostgresMediaQuotaError";
    this.code = code;
  }
}

function validId(value, label) {
  if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid.");
  return value;
}

function validBytes(value, label = "bytes") {
  if (!Number.isSafeInteger(value) || value < 1 || value > 2147483648) {
    throw new RangeError(label + " must be a positive safe integer within the media size limit.");
  }
  return value;
}

function snapshot(row) {
  if (!row) return null;
  const result = {
    tenantId: row.tenant_id,
    limitBytes: Number(row.limit_bytes),
    usedBytes: Number(row.used_bytes),
    reservedBytes: Number(row.reserved_bytes),
    availableBytes: Number(row.limit_bytes) - Number(row.used_bytes) - Number(row.reserved_bytes),
    updatedAt: new Date(row.updated_at).toISOString()
  };
  if (![result.limitBytes,result.usedBytes,result.reservedBytes,result.availableBytes].every(Number.isSafeInteger) ||
      result.limitBytes < 0 || result.usedBytes < 0 || result.reservedBytes < 0 || result.availableBytes < 0) {
    throw new PostgresMediaQuotaError("Database returned an invalid quota row.", "CORRUPT_QUOTA_ROW");
  }
  return Object.freeze(result);
}

async function transaction(pool, tenantId, work) {
  const client = await pool.connect();
  let active = false;
  try {
    await client.query("BEGIN");
    active = true;
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
    const result = await work(client);
    await client.query("COMMIT");
    active = false;
    return result;
  } catch (error) {
    if (active) {
      try { await client.query("ROLLBACK"); } catch { /* preserve primary error */ }
    }
    throw error;
  } finally {
    client.release();
  }
}

function requirePool(pool) {
  if (!pool || typeof pool.connect !== "function") throw new TypeError("PostgreSQL pool is required.");
}

export function createPostgresMediaQuotaRepository({ pool, tenantId } = {}) {
  requirePool(pool);
  const tenant = validId(tenantId, "Tenant id");

  async function lockQuota(client) {
    const result = await client.query(
      "SELECT tenant_id, limit_bytes, used_bytes, reserved_bytes, updated_at " +
      "FROM video_studio_media_quotas WHERE tenant_id = $1 FOR UPDATE",
      [tenant]
    );
    if (!result.rows[0]) throw new PostgresMediaQuotaError("Tenant media quota has not been provisioned.", "QUOTA_NOT_CONFIGURED");
    return snapshot(result.rows[0]);
  }

  async function lockReservation(client, reservationId) {
    const result = await client.query(
      "SELECT tenant_id, reservation_id, project_id, bytes, status " +
      "FROM video_studio_media_quota_reservations " +
      "WHERE tenant_id = $1 AND reservation_id = $2 FOR UPDATE",
      [tenant,reservationId]
    );
    const row = result.rows[0];
    if (!row) return null;
    if (!STATES.has(row.status)) throw new PostgresMediaQuotaError("Quota reservation state is corrupt.", "CORRUPT_RESERVATION");
    return {
      tenantId: row.tenant_id,
      reservationId: row.reservation_id,
      projectId: row.project_id,
      bytes: Number(row.bytes),
      status: row.status
    };
  }

  async function getSnapshot() {
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "SELECT tenant_id, limit_bytes, used_bytes, reserved_bytes, updated_at " +
        "FROM video_studio_media_quotas WHERE tenant_id = $1",
        [tenant]
      );
      return snapshot(result.rows[0]);
    });
  }

  async function reserve({ tenantId: requestedTenant, projectId, reservationId, bytes }) {
    if (requestedTenant !== tenant) throw new PostgresMediaQuotaError("Tenant context mismatch.", "TENANT_CONTEXT_MISMATCH");
    const project = validId(projectId, "Project id");
    const id = validId(reservationId, "Reservation id");
    const amount = validBytes(bytes);
    return transaction(pool, tenant, async client => {
      const quota = await lockQuota(client);
      const existing = await lockReservation(client, id);
      if (existing) {
        if (existing.projectId !== project || existing.bytes !== amount) {
          throw new PostgresMediaQuotaError("Reservation id is already bound to different quota inputs.", "RESERVATION_SCOPE_CONFLICT");
        }
        if (existing.status === "released") {
          throw new PostgresMediaQuotaError("Released reservation ids cannot be reused.", "RESERVATION_ALREADY_RELEASED");
        }
        return Object.freeze({ reservationId: id, bytes: amount, status: existing.status, idempotent: true });
      }
      if (quota.availableBytes < amount) {
        throw new PostgresMediaQuotaError("Tenant media quota exceeded.", "TENANT_QUOTA_EXCEEDED");
      }
      await client.query(
        "UPDATE video_studio_media_quotas SET reserved_bytes = reserved_bytes + $2, updated_at = clock_timestamp() " +
        "WHERE tenant_id = $1",
        [tenant,amount]
      );
      await client.query(
        "INSERT INTO video_studio_media_quota_reservations " +
        "(tenant_id,reservation_id,project_id,bytes,status) VALUES ($1,$2,$3,$4,'reserved')",
        [tenant,id,project,amount]
      );
      return Object.freeze({ reservationId: id, bytes: amount, status: "reserved", idempotent: false });
    });
  }

  async function commit({ tenantId: requestedTenant, reservationId, bytes }) {
    if (requestedTenant !== tenant) throw new PostgresMediaQuotaError("Tenant context mismatch.", "TENANT_CONTEXT_MISMATCH");
    const id = validId(reservationId, "Reservation id");
    const amount = validBytes(bytes);
    return transaction(pool, tenant, async client => {
      await lockQuota(client);
      const reservation = await lockReservation(client, id);
      if (!reservation) throw new PostgresMediaQuotaError("Quota reservation was not found.", "RESERVATION_NOT_FOUND");
      if (reservation.bytes !== amount) throw new PostgresMediaQuotaError("Quota commit byte count does not match reservation.", "RESERVATION_SIZE_MISMATCH");
      if (reservation.status === "committed") return true;
      if (reservation.status !== "reserved") throw new PostgresMediaQuotaError("Quota reservation is not active.", "RESERVATION_NOT_ACTIVE");
      const quotaChanged = await client.query(
        "UPDATE video_studio_media_quotas " +
        "SET reserved_bytes = reserved_bytes - $2, used_bytes = used_bytes + $2, updated_at = clock_timestamp() " +
        "WHERE tenant_id = $1 AND reserved_bytes >= $2 RETURNING tenant_id",
        [tenant,amount]
      );
      if (quotaChanged.rows.length !== 1) throw new PostgresMediaQuotaError("Quota reservation balance is inconsistent.", "QUOTA_LEDGER_UNDERFLOW");
      const changed = await client.query(
        "UPDATE video_studio_media_quota_reservations SET status = 'committed', updated_at = clock_timestamp() " +
        "WHERE tenant_id = $1 AND reservation_id = $2 AND status = 'reserved' RETURNING reservation_id",
        [tenant,id]
      );
      if (changed.rows.length !== 1) throw new PostgresMediaQuotaError("Quota commit lost its reservation race.", "RESERVATION_STATE_CONFLICT");
      return true;
    });
  }

  async function release({ tenantId: requestedTenant, reservationId, bytes }) {
    if (requestedTenant !== tenant) throw new PostgresMediaQuotaError("Tenant context mismatch.", "TENANT_CONTEXT_MISMATCH");
    const id = validId(reservationId, "Reservation id");
    const amount = validBytes(bytes);
    return transaction(pool, tenant, async client => {
      await lockQuota(client);
      const reservation = await lockReservation(client, id);
      if (!reservation) return false;
      if (reservation.bytes !== amount) throw new PostgresMediaQuotaError("Quota release byte count does not match reservation.", "RESERVATION_SIZE_MISMATCH");
      if (reservation.status === "released") return true;
      const column = reservation.status === "reserved" ? "reserved_bytes" : "used_bytes";
      const changed = await client.query(
        "UPDATE video_studio_media_quotas SET " + column + " = " + column +
        " - $2, updated_at = clock_timestamp() WHERE tenant_id = $1 AND " + column + " >= $2 RETURNING tenant_id",
        [tenant,amount]
      );
      if (changed.rows.length !== 1) throw new PostgresMediaQuotaError("Quota ledger underflow prevented.", "QUOTA_LEDGER_UNDERFLOW");
      const marked = await client.query(
        "UPDATE video_studio_media_quota_reservations SET status = 'released', updated_at = clock_timestamp() " +
        "WHERE tenant_id = $1 AND reservation_id = $2 AND status = $3 RETURNING reservation_id",
        [tenant,id,reservation.status]
      );
      if (marked.rows.length !== 1) throw new PostgresMediaQuotaError("Quota release lost its reservation race.", "RESERVATION_STATE_CONFLICT");
      return true;
    });
  }

  return Object.freeze({ getSnapshot, reserve, commit, release });
}
