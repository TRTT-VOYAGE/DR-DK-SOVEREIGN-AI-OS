function requirePool(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('A PostgreSQL query pool is required.');
}

function requiredText(value, label, maximum) {
  if (typeof value !== 'string' || !value || value.length > maximum || value.trim() !== value) {
    throw new TypeError(label + ' is invalid.');
  }
  return value;
}

function safeEpoch(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(label + ' must be a non-negative safe integer.');
  return value;
}

function mapRow(row) {
  return {
    id: row.id,
    createdAt: Number(row.created_at),
    expiresAt: Number(row.expires_at),
    lastSeenAt: row.last_seen_at == null ? null : Number(row.last_seen_at),
    deviceLabel: row.metadata?.deviceLabel ?? null,
    platform: row.metadata?.platform ?? null,
    browser: row.metadata?.browser ?? null
  };
}

/**
 * Read/revoke adapter for the opaque-session inventory. Every mutation is
 * scoped by both issuer and subject, so a guessed session UUID cannot cross
 * account boundaries. Raw bearer-token digests are never returned.
 */
export function createPostgresIdentitySessionInventoryRepository({ pool } = {}) {
  requirePool(pool);
  return Object.freeze({
    async listActiveSessionsForSubject({ issuer, subject, now, limit }) {
      requiredText(issuer, 'Issuer', 512);
      requiredText(subject, 'Subject', 512);
      safeEpoch(now, 'Current time');
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new RangeError('Session page limit must be 1..100.');
      const result = await pool.query(
        `SELECT id,
          floor(extract(epoch from created_at))::bigint AS created_at,
          floor(extract(epoch from expires_at))::bigint AS expires_at,
          CASE WHEN last_seen_at IS NULL THEN NULL
            ELSE floor(extract(epoch from last_seen_at))::bigint END AS last_seen_at,
          metadata
         FROM video_studio_sessions
         WHERE issuer = $1 AND subject = $2
           AND revoked_at IS NULL AND expires_at > to_timestamp($3)
         ORDER BY COALESCE(last_seen_at, created_at) DESC, id DESC
         LIMIT $4`,
        [issuer, subject, now, limit]
      );
      return Object.freeze(result.rows.map(mapRow));
    },

    async revokeSessionForSubject({ issuer, subject, sessionId, revokedAt }) {
      requiredText(issuer, 'Issuer', 512);
      requiredText(subject, 'Subject', 512);
      requiredText(sessionId, 'Session id', 128);
      safeEpoch(revokedAt, 'Revocation time');
      const result = await pool.query(
        `UPDATE video_studio_sessions
         SET revoked_at = to_timestamp($4)
         WHERE issuer = $1 AND subject = $2 AND id = $3
           AND revoked_at IS NULL
         RETURNING id`,
        [issuer, subject, sessionId, revokedAt]
      );
      return result.rowCount === 1;
    },

    async revokeOtherSessionsForSubject({ issuer, subject, currentSessionId, revokedAt }) {
      requiredText(issuer, 'Issuer', 512);
      requiredText(subject, 'Subject', 512);
      requiredText(currentSessionId, 'Current session id', 128);
      safeEpoch(revokedAt, 'Revocation time');
      const result = await pool.query(
        `UPDATE video_studio_sessions
         SET revoked_at = to_timestamp($4)
         WHERE issuer = $1 AND subject = $2 AND id <> $3
           AND revoked_at IS NULL AND expires_at > to_timestamp($4)
         RETURNING id`,
        [issuer, subject, currentSessionId, revokedAt]
      );
      return result.rowCount;
    },

    async revokeAllSessionsForSubject({ issuer, subject, revokedAt }) {
      requiredText(issuer, 'Issuer', 512);
      requiredText(subject, 'Subject', 512);
      safeEpoch(revokedAt, 'Revocation time');
      const result = await pool.query(
        `UPDATE video_studio_sessions
         SET revoked_at = to_timestamp($3)
         WHERE issuer = $1 AND subject = $2 AND revoked_at IS NULL
         RETURNING id`,
        [issuer, subject, revokedAt]
      );
      return result.rowCount;
    }
  });
}
