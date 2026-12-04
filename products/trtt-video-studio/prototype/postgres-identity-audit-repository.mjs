import { createHash } from 'node:crypto';

const ZERO_HASH = '0'.repeat(64);
const HASH = /^[a-f0-9]{64}$/;
const EVENTS = new Set([
  'account_registered', 'account_registration_rejected', 'login_succeeded',
  'login_failed', 'email_verification_requested', 'email_verification_succeeded',
  'password_reset_requested', 'password_reset_completed', 'password_changed',
  'account_suspended', 'account_reactivated', 'account_deactivated',
  'session_created', 'session_rotated', 'session_revoked',
  'sessions_revoked_all', 'rate_limit_triggered', 'authentication_denied',
  'identity_configuration_changed'
]);

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
}

function requirePool(pool) {
  if (!pool || typeof pool.connect !== 'function' || typeof pool.query !== 'function') throw new TypeError('A PostgreSQL pool with connect() and query() is required.');
}

function validateEvent(event) {
  if (!event || !EVENTS.has(event.eventType) || typeof event.id !== 'string' ||
      !HASH.test(event.actorFingerprint) ||
      (event.accountFingerprint !== null && !HASH.test(event.accountFingerprint)) ||
      (event.ipFingerprint !== null && !HASH.test(event.ipFingerprint)) ||
      (event.userAgentFingerprint !== null && !HASH.test(event.userAgentFingerprint)) ||
      !Number.isSafeInteger(event.occurredAt) || event.occurredAt < 0 ||
      !event.metadata || typeof event.metadata !== 'object' || Array.isArray(event.metadata)) {
    throw new TypeError('Identity audit event is malformed.');
  }
}

async function transaction(pool, work) {
  const client = await pool.connect();
  let active = false;
  try {
    await client.query('BEGIN');
    active = true;
    const value = await work(client);
    await client.query('COMMIT');
    active = false;
    return value;
  } catch (error) {
    if (active) {
      try { await client.query('ROLLBACK'); } catch { /* preserve original failure */ }
    }
    throw error;
  } finally {
    client.release();
  }
}

/**
 * PostgreSQL append-only identity audit repository.
 *
 * Per-stream advisory transaction locks serialize hash-chain appends even
 * when two application instances record events for the same pseudonymous
 * account. The migration rejects UPDATE and DELETE at the database layer.
 */
export function createPostgresIdentityAuditRepository({ pool } = {}) {
  requirePool(pool);
  return Object.freeze({
    async appendEvent(event) {
      validateEvent(event);
      const stream = event.accountFingerprint ?? event.actorFingerprint;
      return transaction(pool, async client => {
        await client.query(
          'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
          [stream]
        );
        const last = await client.query(
          `SELECT sequence, event_hash
           FROM video_studio_identity_audit_events
           WHERE stream_fingerprint = $1
           ORDER BY sequence DESC
           LIMIT 1`,
          [stream]
        );
        const sequence = last.rows.length ? Number(last.rows[0].sequence) + 1 : 1;
        const previousHash = last.rows.length ? last.rows[0].event_hash : ZERO_HASH;
        if (!Number.isSafeInteger(sequence) || sequence < 1 || !HASH.test(previousHash)) {
          throw new Error('Identity audit chain head is malformed.');
        }
        const eventHash = createHash('sha256')
          .update(previousHash + '\n' + canonical(event))
          .digest('hex');
        await client.query(
          `INSERT INTO video_studio_identity_audit_events
            (id, stream_fingerprint, sequence, event_type, occurred_at,
             event_payload, previous_hash, event_hash, created_at)
           VALUES ($1, $2, $3, $4, to_timestamp($5), $6::jsonb,
             $7, $8, clock_timestamp())`,
          [event.id, stream, sequence, event.eventType, event.occurredAt,
            JSON.stringify(event), previousHash, eventHash]
        );
        return Object.freeze({ id: event.id, sequence, previousHash, eventHash });
      });
    },

    async listEvents({ streamFingerprint, afterSequence = 0, limit = 100 } = {}) {
      if (typeof streamFingerprint !== 'string' || !HASH.test(streamFingerprint)) {
        throw new TypeError('Audit stream fingerprint must be SHA-256 hex.');
      }
      if (!Number.isSafeInteger(afterSequence) || afterSequence < 0 ||
          !Number.isSafeInteger(limit) || limit < 1 || limit > 500) {
        throw new RangeError('Audit pagination bounds are invalid.');
      }
      const result = await pool.query(
        `SELECT id, stream_fingerprint, sequence, event_type,
          floor(extract(epoch from occurred_at))::bigint AS occurred_at,
          event_payload, previous_hash, event_hash
         FROM video_studio_identity_audit_events
         WHERE stream_fingerprint = $1 AND sequence > $2
         ORDER BY sequence ASC
         LIMIT $3`,
        [streamFingerprint, afterSequence, limit]
      );
      return Object.freeze(result.rows.map(row => Object.freeze({
        id: row.id,
        streamFingerprint: row.stream_fingerprint,
        sequence: Number(row.sequence),
        eventType: row.event_type,
        occurredAt: Number(row.occurred_at),
        payload: typeof row.event_payload === 'string' ? JSON.parse(row.event_payload) : row.event_payload,
        previousHash: row.previous_hash,
        eventHash: row.event_hash
      })));
    }
  });
}
