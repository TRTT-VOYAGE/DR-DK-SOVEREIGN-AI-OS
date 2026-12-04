function requirePool(pool) {
  if (!pool || typeof pool.connect !== 'function') throw new TypeError('A PostgreSQL pool with connect() is required.');
}

function sessionRow(row) {
  if (!row) return null;
  return {
    id: row.id, issuer: row.issuer, subject: row.subject,
    createdAt: Number(row.created_at), expiresAt: Number(row.expires_at),
    revokedAt: row.revoked_at == null ? null : Number(row.revoked_at),
    lastSeenAt: row.last_seen_at == null ? null : Number(row.last_seen_at),
    metadata: row.metadata ?? {}
  };
}

async function transaction(pool, work) {
  const client = await pool.connect();
  let began = false;
  try {
    await client.query('BEGIN');
    began = true;
    const value = await work(client);
    await client.query('COMMIT');
    began = false;
    return value;
  } catch (error) {
    if (began) {
      try { await client.query('ROLLBACK'); } catch { /* preserve original failure */ }
    }
    throw error;
  } finally {
    client.release();
  }
}

/**
 * PostgreSQL adapter for createOpaqueSessionService.
 * The application role must be narrowly scoped to this table; never expose
 * this repository or its pool to request-controlled SQL.
 */
export function createPostgresSessionRepository({ pool } = {}) {
  requirePool(pool);

  return Object.freeze({
    async insertSession(input) {
      return transaction(pool, async client => {
        const result = await client.query(
          `INSERT INTO video_studio_sessions
            (token_hash, issuer, subject, created_at, expires_at, metadata, revoked_at)
           VALUES ($1, $2, $3, to_timestamp($4), to_timestamp($5), $6::jsonb, NULL)
           RETURNING id, issuer, subject,
             floor(extract(epoch from created_at))::bigint AS created_at,
             floor(extract(epoch from expires_at))::bigint AS expires_at,
             NULL::bigint AS revoked_at, NULL::bigint AS last_seen_at, metadata`,
          [input.tokenHash, input.issuer, input.subject, input.createdAt, input.expiresAt, JSON.stringify(input.metadata)]
        );
        return sessionRow(result.rows[0]);
      });
    },

    async findActiveSessionByTokenHash({ tokenHash, now }) {
      const result = await pool.query(
        `SELECT id, issuer, subject,
          floor(extract(epoch from created_at))::bigint AS created_at,
          floor(extract(epoch from expires_at))::bigint AS expires_at,
          CASE WHEN revoked_at IS NULL THEN NULL ELSE floor(extract(epoch from revoked_at))::bigint END AS revoked_at,
          CASE WHEN last_seen_at IS NULL THEN NULL ELSE floor(extract(epoch from last_seen_at))::bigint END AS last_seen_at,
          metadata
         FROM video_studio_sessions
         WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > to_timestamp($2)
         LIMIT 1`,
        [tokenHash, now]
      );
      return sessionRow(result.rows[0]);
    },

    async touchSession({ sessionId, lastSeenAt }) {
      await pool.query(
        `UPDATE video_studio_sessions SET last_seen_at = to_timestamp($2)
         WHERE id = $1 AND revoked_at IS NULL`,
        [sessionId, lastSeenAt]
      );
    },

    async revokeSession({ tokenHash, revokedAt }) {
      const result = await pool.query(
        `UPDATE video_studio_sessions SET revoked_at = to_timestamp($2)
         WHERE token_hash = $1 AND revoked_at IS NULL RETURNING id`,
        [tokenHash, revokedAt]
      );
      return result.rowCount === 1;
    },

    async revokeAllSessionsForSubject({ issuer, subject, revokedAt }) {
      const result = await pool.query(
        `UPDATE video_studio_sessions
         SET revoked_at = to_timestamp($3)
         WHERE issuer = $1 AND subject = $2 AND revoked_at IS NULL
           AND expires_at > to_timestamp($3)
         RETURNING id`,
        [issuer, subject, revokedAt]
      );
      return result.rowCount;
    },

    async consumeAndRotateSession({ oldTokenHash, newTokenHash, now, expiresAt }) {
      return transaction(pool, async client => {
        const consumed = await client.query(
          `UPDATE video_studio_sessions
           SET revoked_at = to_timestamp($2)
           WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > to_timestamp($2)
           RETURNING issuer, subject, metadata`,
          [oldTokenHash, now]
        );
        if (consumed.rowCount !== 1) return { consumed: false };
        const old = consumed.rows[0];
        const inserted = await client.query(
          `INSERT INTO video_studio_sessions
            (token_hash, issuer, subject, created_at, expires_at, metadata, revoked_at)
           VALUES ($1, $2, $3, to_timestamp($4), to_timestamp($5), $6::jsonb, NULL)
           RETURNING id, issuer, subject,
             floor(extract(epoch from created_at))::bigint AS created_at,
             floor(extract(epoch from expires_at))::bigint AS expires_at,
             NULL::bigint AS revoked_at, NULL::bigint AS last_seen_at, metadata`,
          [newTokenHash, old.issuer, old.subject, now, expiresAt, JSON.stringify(old.metadata ?? {})]
        );
        return { consumed: true, session: sessionRow(inserted.rows[0]) };
      });
    }
  });
}
