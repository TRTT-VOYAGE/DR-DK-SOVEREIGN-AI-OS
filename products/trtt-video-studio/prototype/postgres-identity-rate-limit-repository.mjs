function requirePool(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('A PostgreSQL query pool is required.');
}

function safeInteger(value, label, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(label + ' is outside its permitted range.');
  }
  return value;
}

function safeDigest(value) {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value)) {
    throw new TypeError('Rate-limit bucket hash must be SHA-256 hex.');
  }
  return value;
}

const ACTION = /^[a-z_]{3,32}$/;
const DIMENSION = /^(ip|account|email|device|key)$/;

/**
 * Atomic PostgreSQL fixed-window counter adapter.
 *
 * The single-statement UPSERT serializes concurrent requests for a bucket.
 * Raw identifiers never enter this adapter; bucket hashes are HMACs generated
 * by identity-rate-limit.mjs. Use a dedicated table-scoped database role.
 */
export function createPostgresIdentityRateLimitRepository({ pool } = {}) {
  requirePool(pool);
  return Object.freeze({
    async consumeBucket(input = {}) {
      const bucketHash = safeDigest(input.bucketHash);
      if (typeof input.action !== 'string' || !ACTION.test(input.action)) throw new TypeError('Rate-limit action is invalid.');
      if (typeof input.dimension !== 'string' || !DIMENSION.test(input.dimension)) throw new TypeError('Rate-limit dimension is invalid.');
      const limit = safeInteger(input.limit, 'Limit', 1, 10000);
      const windowSeconds = safeInteger(input.windowSeconds, 'Window', 1, 86400);
      const cooldownSeconds = safeInteger(input.cooldownSeconds, 'Cooldown', 1, 604800);
      const now = safeInteger(input.now, 'Current time', 0, Number.MAX_SAFE_INTEGER);
      const result = await pool.query(
        `WITH bumped AS (
           INSERT INTO video_studio_identity_rate_limits
             (bucket_hash, action, dimension, window_started_at, hits, blocked_until, updated_at)
           VALUES ($1, $2, $3,
             to_timestamp(floor($4::numeric / $5) * $5), 1, NULL, to_timestamp($4))
           ON CONFLICT (bucket_hash) DO UPDATE
           SET action = EXCLUDED.action,
               dimension = EXCLUDED.dimension,
               window_started_at = CASE
                 WHEN video_studio_identity_rate_limits.window_started_at
                      + ($5 * interval '1 second') <= to_timestamp($4)
                 THEN EXCLUDED.window_started_at
                 ELSE video_studio_identity_rate_limits.window_started_at
               END,
               hits = CASE
                 WHEN video_studio_identity_rate_limits.window_started_at
                      + ($5 * interval '1 second') <= to_timestamp($4)
                 THEN 1
                 ELSE video_studio_identity_rate_limits.hits + 1
               END,
               blocked_until = CASE
                 WHEN video_studio_identity_rate_limits.window_started_at
                      + ($5 * interval '1 second') <= to_timestamp($4)
                 THEN NULL
                 ELSE video_studio_identity_rate_limits.blocked_until
               END,
               updated_at = to_timestamp($4)
           RETURNING bucket_hash, hits
         ),
         finalized AS (
           UPDATE video_studio_identity_rate_limits AS current
           SET blocked_until = CASE
             WHEN bumped.hits > $6
             THEN GREATEST(COALESCE(current.blocked_until, to_timestamp($4)), to_timestamp($4 + $7))
             WHEN current.blocked_until <= to_timestamp($4) THEN NULL
             ELSE current.blocked_until
           END
           FROM bumped
           WHERE current.bucket_hash = bumped.bucket_hash
           RETURNING current.hits,
             CASE WHEN current.blocked_until IS NULL THEN NULL
               ELSE floor(extract(epoch from current.blocked_until))::bigint END AS blocked_until
         )
         SELECT hits, blocked_until FROM finalized`,
        [bucketHash, input.action, input.dimension, now, windowSeconds, limit, cooldownSeconds]
      );
      const row = result.rows?.[0];
      if (!row) throw new Error('PostgreSQL rate-limit query returned no decision.');
      const hits = Number(row.hits);
      const blockedUntil = row.blocked_until == null ? 0 : Number(row.blocked_until);
      if (!Number.isSafeInteger(hits) || hits < 1 || !Number.isSafeInteger(blockedUntil) || blockedUntil < 0) {
        throw new Error('PostgreSQL rate-limit query returned malformed counters.');
      }
      const allowed = hits <= limit && blockedUntil <= now;
      return Object.freeze({
        allowed,
        remaining: Math.max(0, limit - hits),
        retryAfterSeconds: allowed ? 0 : Math.max(1, blockedUntil - now)
      });
    },

    async pruneExpired({ now, retentionSeconds = 604800, limit = 1000 } = {}) {
      const current = safeInteger(now, 'Current time', 0, Number.MAX_SAFE_INTEGER);
      const retention = safeInteger(retentionSeconds, 'Retention', 60, 31536000);
      const batch = safeInteger(limit, 'Prune limit', 1, 10000);
      const result = await pool.query(
        `WITH expired AS (
           SELECT bucket_hash
           FROM video_studio_identity_rate_limits
           WHERE updated_at < to_timestamp($1 - $2)
             AND (blocked_until IS NULL OR blocked_until < to_timestamp($1))
           ORDER BY updated_at ASC, bucket_hash ASC
           LIMIT $3
         )
         DELETE FROM video_studio_identity_rate_limits AS target
         USING expired
         WHERE target.bucket_hash = expired.bucket_hash
         RETURNING target.bucket_hash`,
        [current, retention, batch]
      );
      return result.rowCount;
    }
  });
}
