function requirePool(pool) {
  if (!pool || typeof pool.connect !== 'function') throw new TypeError('A PostgreSQL pool with connect() is required.');
}

function text(value, label, maximum) {
  if (typeof value !== 'string' || value.length < 1 || value.length > maximum || value.trim() !== value) {
    throw new TypeError(label + ' is invalid.');
  }
  return value;
}

function epoch(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(label + ' must be a non-negative safe integer.');
  return value;
}

function digest(value) {
  text(value, 'Token digest', 64);
  if (!/^[0-9a-f]{64}$/.test(value)) throw new TypeError('Token digest must be SHA-256 hex.');
  return value;
}

function purpose(value) {
  if (!['verification', 'password_reset'].includes(value)) throw new TypeError('Outbox purpose is invalid.');
  return value;
}

async function transaction(pool, work) {
  const client = await pool.connect();
  let active = false;
  try {
    await client.query('BEGIN');
    active = true;
    const result = await work(client);
    await client.query('COMMIT');
    active = false;
    return result;
  } catch (error) {
    if (active) {
      try { await client.query('ROLLBACK'); } catch { /* preserve original failure */ }
    }
    throw error;
  } finally {
    client.release();
  }
}

function claimedRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    accountId: row.account_id,
    purpose: row.purpose,
    keyId: row.key_id,
    ciphertext: row.ciphertext,
    attempts: Number(row.attempts),
    leaseToken: row.lease_token
  };
}

function requireLeaseResult(result, action) {
  if (result.rowCount !== 1) {
    const error = new Error('Identity outbox lease was lost before ' + action + '.');
    error.code = 'OUTBOX_LEASE_LOST';
    throw error;
  }
}

/**
 * PostgreSQL queue adapter for identity-email-outbox.mjs.
 *
 * Every claim and state transition is bounded and parameterized. The adapter
 * stores encrypted envelopes only; it has no access to the encryption key or
 * mail provider. Use a dedicated database role with table-scoped privileges.
 */
export function createPostgresIdentityOutboxRepository({ pool } = {}) {
  requirePool(pool);

  return Object.freeze({
    async enqueueMessage(input) {
      const accountId = text(input.accountId, 'Account id', 128);
      const messagePurpose = purpose(input.purpose);
      const tokenHash = digest(input.tokenHash);
      const keyId = text(input.keyId, 'Encryption key id', 256);
      const ciphertext = text(input.ciphertext, 'Ciphertext', 65536);
      const createdAt = epoch(input.createdAt, 'Created at');
      const availableAt = epoch(input.availableAt, 'Available at');
      if (availableAt < createdAt) throw new RangeError('Outbox availability cannot precede creation.');
      if (input.attempts !== 0) throw new TypeError('New outbox messages must start with zero attempts.');
      const result = await pool.query(
        `INSERT INTO video_studio_identity_email_outbox
          (account_id, purpose, token_hash, key_id, ciphertext, attempts, available_at, created_at)
         VALUES ($1, $2, $3, $4, $5, 0, to_timestamp($6), to_timestamp($7))
         ON CONFLICT (token_hash) DO NOTHING
         RETURNING id`,
        [accountId, messagePurpose, tokenHash, keyId, ciphertext, availableAt, createdAt]
      );
      return result.rowCount === 1;
    },

    async claimMessages({ now, limit, leaseUntil } = {}) {
      const current = epoch(now, 'Claim time');
      const maximum = Number.isSafeInteger(limit) && limit >= 1 && limit <= 100 ? limit : null;
      if (maximum === null) throw new RangeError('Claim limit must be between 1 and 100.');
      const until = epoch(leaseUntil, 'Lease expiry');
      if (until <= current || until - current > 900) throw new RangeError('Outbox lease must be in the next 15 minutes.');
      return transaction(pool, async client => {
        const result = await client.query(
          `WITH candidates AS (
             SELECT id
             FROM video_studio_identity_email_outbox
             WHERE delivered_at IS NULL AND dead_letter_at IS NULL
               AND available_at <= to_timestamp($1)
               AND (locked_until IS NULL OR locked_until <= to_timestamp($1))
             ORDER BY available_at ASC, created_at ASC, id ASC
             FOR UPDATE SKIP LOCKED
             LIMIT $2
           )
           UPDATE video_studio_identity_email_outbox AS outbox
           SET attempts = attempts + 1,
               locked_until = to_timestamp($3),
               lease_token = gen_random_uuid()
           FROM candidates
           WHERE outbox.id = candidates.id
           RETURNING outbox.id, outbox.account_id, outbox.purpose,
             outbox.key_id, outbox.ciphertext, outbox.attempts, outbox.lease_token`,
          [current, maximum, until]
        );
        return result.rows.map(claimedRow);
      });
    },

    async markDelivered({ id, leaseToken, deliveredAt } = {}) {
      text(id, 'Outbox id', 128);
      text(leaseToken, 'Lease token', 128);
      const now = epoch(deliveredAt, 'Delivery time');
      const result = await pool.query(
        `UPDATE video_studio_identity_email_outbox
         SET delivered_at = to_timestamp($3), locked_until = NULL, lease_token = NULL,
             last_error_code = NULL
         WHERE id = $1 AND lease_token = $2 AND locked_until > to_timestamp($3)
           AND delivered_at IS NULL AND dead_letter_at IS NULL
         RETURNING id`,
        [id, leaseToken, now]
      );
      requireLeaseResult(result, 'mark delivery');
      return true;
    },

    async rescheduleMessage({ id, leaseToken, availableAt, errorCode } = {}) {
      text(id, 'Outbox id', 128);
      text(leaseToken, 'Lease token', 128);
      const next = epoch(availableAt, 'Next availability');
      const code = text(errorCode, 'Error code', 64);
      if (!/^[A-Z0-9_]{1,64}$/.test(code)) throw new TypeError('Outbox error code is invalid.');
      const result = await pool.query(
        `UPDATE video_studio_identity_email_outbox
         SET available_at = to_timestamp($3), locked_until = NULL, lease_token = NULL,
             last_error_code = $4
         WHERE id = $1 AND lease_token = $2
           AND delivered_at IS NULL AND dead_letter_at IS NULL
         RETURNING id`,
        [id, leaseToken, next, code]
      );
      requireLeaseResult(result, 'reschedule');
      return true;
    },

    async markDeadLetter({ id, leaseToken, failedAt, errorCode } = {}) {
      text(id, 'Outbox id', 128);
      text(leaseToken, 'Lease token', 128);
      const now = epoch(failedAt, 'Failure time');
      const code = text(errorCode, 'Error code', 64);
      if (!/^[A-Z0-9_]{1,64}$/.test(code)) throw new TypeError('Outbox error code is invalid.');
      const result = await pool.query(
        `UPDATE video_studio_identity_email_outbox
         SET dead_letter_at = to_timestamp($3), locked_until = NULL, lease_token = NULL,
             last_error_code = $4
         WHERE id = $1 AND lease_token = $2
           AND delivered_at IS NULL AND dead_letter_at IS NULL
         RETURNING id`,
        [id, leaseToken, now, code]
      );
      requireLeaseResult(result, 'dead-letter');
      return true;
    }
  });
}
