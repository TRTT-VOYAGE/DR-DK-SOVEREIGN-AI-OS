/**
 * PostgreSQL persistence for private media upload sessions and asset metadata.
 * All methods are tenant-scoped and use one transaction-local RLS context.
 * The tenant id must be derived from a verified server-side principal.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const UPLOAD_STATES = new Set(["initiated", "completing", "completed", "aborted", "failed", "expired"]);
const ASSET_STATES = new Set(["active", "deleting", "deleted"]);

export class PostgresMediaRepositoryError extends Error {
  constructor(message, code = "MEDIA_REPOSITORY_ERROR", options = {}) {
    super(message, options);
    this.name = "PostgresMediaRepositoryError";
    this.code = code;
  }
}

function validId(value, label) {
  if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid.");
  return value;
}

function safeUpload(row) {
  if (!row) return null;
  const result = {
    id: row.id, tenantId: row.tenant_id, projectId: row.project_id,
    subject: row.subject, objectKey: row.object_key,
    providerUploadId: row.provider_upload_id, fileName: row.file_name,
    contentType: row.content_type, expectedBytes: Number(row.expected_bytes),
    checksum: row.checksum_sha256, partSize: Number(row.part_size),
    expectedParts: Number(row.expected_parts), status: row.status,
    expiresAt: new Date(row.expires_at).toISOString(),
    createdAt: new Date(row.created_at).toISOString(),
    completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null
  };
  if (!UPLOAD_STATES.has(result.status) || !Number.isSafeInteger(result.expectedBytes) ||
      !Number.isSafeInteger(result.expectedParts)) {
    throw new PostgresMediaRepositoryError("Database returned an invalid upload row.", "CORRUPT_MEDIA_ROW");
  }
  return Object.freeze(result);
}

function safeAsset(row) {
  if (!row) return null;
  const result = {
    id: row.id, tenantId: row.tenant_id, projectId: row.project_id,
    subject: row.subject, objectKey: row.object_key, fileName: row.file_name,
    contentType: row.content_type, size: Number(row.size_bytes),
    checksum: row.checksum_sha256, status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
    deletedAt: row.deleted_at ? new Date(row.deleted_at).toISOString() : null
  };
  if (!ASSET_STATES.has(result.status) || !Number.isSafeInteger(result.size) || result.size < 1) {
    throw new PostgresMediaRepositoryError("Database returned an invalid asset row.", "CORRUPT_MEDIA_ROW");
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
    const value = await work(client);
    await client.query("COMMIT");
    active = false;
    return value;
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

const UPLOAD_COLUMNS = "id, tenant_id, project_id, subject, object_key, provider_upload_id, file_name, content_type, expected_bytes, checksum_sha256, part_size, expected_parts, status, expires_at, created_at, completed_at";
const ASSET_COLUMNS = "id, tenant_id, project_id, subject, object_key, file_name, content_type, size_bytes, checksum_sha256, status, created_at, deleted_at";

export function createPostgresMediaAssetRepository({ pool, tenantId } = {}) {
  requirePool(pool);
  if (typeof tenantId !== "string" || !ID.test(tenantId)) throw new TypeError("Tenant id is invalid.");
  const tenant = tenantId;

  async function createUpload(row) {
    if (row.tenantId !== tenant) throw new PostgresMediaRepositoryError("Tenant context mismatch.", "TENANT_CONTEXT_MISMATCH");
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "INSERT INTO video_studio_media_uploads " +
        "(tenant_id,id,project_id,subject,object_key,provider_upload_id,file_name,content_type,expected_bytes,checksum_sha256,part_size,expected_parts,status,expires_at,created_at) " +
        "VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING " + UPLOAD_COLUMNS,
        [tenant,row.id,row.projectId,row.subject,row.objectKey,row.providerUploadId,row.fileName,
          row.contentType,row.expectedBytes,row.checksum,row.partSize,row.expectedParts,row.status,row.expiresAt,row.createdAt]
      );
      return safeUpload(result.rows[0]);
    });
  }

  async function getUpload({ tenantId: requestedTenant, id }) {
    if (requestedTenant !== tenant) return null;
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "SELECT " + UPLOAD_COLUMNS + " FROM video_studio_media_uploads WHERE tenant_id = $1 AND id = $2",
        [tenant,validId(id,"Upload id")]
      );
      return safeUpload(result.rows[0]);
    });
  }

  async function markUploadState({ tenantId: requestedTenant, id, status }) {
    if (requestedTenant !== tenant) return false;
    if (!UPLOAD_STATES.has(status)) throw new TypeError("Upload state is invalid.");
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "UPDATE video_studio_media_uploads SET status = $3, " +
        "completed_at = CASE WHEN $3 = 'completed' THEN clock_timestamp() ELSE completed_at END " +
        "WHERE tenant_id = $1 AND id = $2 AND status IN ('initiated','completing','failed','expired') RETURNING id",
        [tenant,validId(id,"Upload id"),status]
      );
      return result.rows.length === 1;
    });
  }

  async function finalizeUpload({ tenantId: requestedTenant, uploadId, asset }) {
    if (requestedTenant !== tenant || asset?.tenantId !== tenant) {
      throw new PostgresMediaRepositoryError("Tenant context mismatch.", "TENANT_CONTEXT_MISMATCH");
    }
    if (asset.id !== uploadId || asset.status !== "active") throw new TypeError("Final asset identity or state is invalid.");
    return transaction(pool, tenant, async client => {
      const locked = await client.query(
        "SELECT id, project_id, object_key, expected_bytes, checksum_sha256, status " +
        "FROM video_studio_media_uploads WHERE tenant_id = $1 AND id = $2 FOR UPDATE",
        [tenant,validId(uploadId,"Upload id")]
      );
      const upload = locked.rows[0];
      if (!upload || upload.status !== "completing" || upload.project_id !== asset.projectId ||
          upload.object_key !== asset.objectKey || Number(upload.expected_bytes) !== asset.size ||
          upload.checksum_sha256 !== asset.checksum) {
        throw new PostgresMediaRepositoryError("Upload is not eligible for atomic finalization.", "UPLOAD_STATE_CONFLICT");
      }
      const inserted = await client.query(
        "INSERT INTO video_studio_media_assets " +
        "(tenant_id,id,project_id,subject,object_key,file_name,content_type,size_bytes,checksum_sha256,status,created_at) " +
        "VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'active',$10) RETURNING " + ASSET_COLUMNS,
        [tenant,asset.id,asset.projectId,asset.subject,asset.objectKey,asset.fileName,
          asset.contentType,asset.size,asset.checksum,asset.createdAt]
      );
      const updated = await client.query(
        "UPDATE video_studio_media_uploads SET status = 'completed', completed_at = $3 " +
        "WHERE tenant_id = $1 AND id = $2 AND status = 'completing' RETURNING id",
        [tenant,validId(uploadId,"Upload id"),asset.createdAt]
      );
      if (updated.rows.length !== 1) throw new PostgresMediaRepositoryError("Upload completion race detected.", "UPLOAD_STATE_CONFLICT");
      return safeAsset(inserted.rows[0]);
    });
  }

  async function listAssets({ tenantId: requestedTenant, projectId, limit, before }) {
    if (requestedTenant !== tenant) return [];
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new RangeError("Asset limit is invalid.");
    const values = [tenant,validId(projectId,"Project id")];
    let cursor = "";
    if (before !== undefined) {
      if (typeof before !== "string" || before.length > 256) throw new TypeError("Asset cursor is invalid.");
      values.push(before);
      cursor = " AND (created_at, id) < ($3::timestamptz, $4)";
    }
    values.push(limit);
    const limitIndex = values.length;
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "SELECT " + ASSET_COLUMNS + " FROM video_studio_media_assets " +
        "WHERE tenant_id = $1 AND project_id = $2 AND status = 'active'" + cursor +
        " ORDER BY created_at DESC, id DESC LIMIT $" + limitIndex,
        values
      );
      return result.rows.map(safeAsset);
    });
  }

  async function getAsset({ tenantId: requestedTenant, id }) {
    if (requestedTenant !== tenant) return null;
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "SELECT " + ASSET_COLUMNS + " FROM video_studio_media_assets WHERE tenant_id = $1 AND id = $2",
        [tenant,validId(id,"Asset id")]
      );
      return safeAsset(result.rows[0]);
    });
  }

  async function markAssetDeleting({ tenantId: requestedTenant, id }) {
    if (requestedTenant !== tenant) return false;
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "UPDATE video_studio_media_assets SET status = 'deleting' " +
        "WHERE tenant_id = $1 AND id = $2 AND status = 'active' RETURNING id",
        [tenant,validId(id,"Asset id")]
      );
      return result.rows.length === 1;
    });
  }

  async function finishAssetDelete({ tenantId: requestedTenant, id, deletedAt }) {
    if (requestedTenant !== tenant) return false;
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "UPDATE video_studio_media_assets SET status = 'deleted', deleted_at = $3 " +
        "WHERE tenant_id = $1 AND id = $2 AND status = 'deleting' RETURNING id",
        [tenant,validId(id,"Asset id"),deletedAt]
      );
      if (result.rows.length !== 1) throw new PostgresMediaRepositoryError("Asset is not awaiting deletion.", "ASSET_DELETE_STATE_CONFLICT");
      return true;
    });
  }

  async function listExpiredUploads({ tenantId: requestedTenant, before, limit = 100 }) {
    if (requestedTenant !== tenant) return [];
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) throw new RangeError("Upload cleanup limit is invalid.");
    const cutoff = new Date(before).toISOString();
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "SELECT " + UPLOAD_COLUMNS + " FROM video_studio_media_uploads " +
        "WHERE tenant_id = $1 AND status = 'initiated' AND expires_at <= $2 " +
        "ORDER BY expires_at ASC, id ASC LIMIT $3",
        [tenant,cutoff,limit]
      );
      return result.rows.map(safeUpload);
    });
  }

  async function listDeletingAssets({ tenantId: requestedTenant, limit = 100 }) {
    if (requestedTenant !== tenant) return [];
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) throw new RangeError("Asset cleanup limit is invalid.");
    return transaction(pool, tenant, async client => {
      const result = await client.query(
        "SELECT " + ASSET_COLUMNS + " FROM video_studio_media_assets " +
        "WHERE tenant_id = $1 AND status = 'deleting' " +
        "ORDER BY created_at ASC, id ASC LIMIT $2",
        [tenant,limit]
      );
      return result.rows.map(safeAsset);
    });
  }

  return Object.freeze({createUpload,getUpload,markUploadState,finalizeUpload,listAssets,getAsset,markAssetDeleting,finishAssetDelete,listExpiredUploads,listDeletingAssets});
}
