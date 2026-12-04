import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresIdentityRateLimitRepository } from '../prototype/postgres-identity-rate-limit-repository.mjs';
import { createPostgresIdentityAuditRepository } from '../prototype/postgres-identity-audit-repository.mjs';
import { createPostgresIdentitySessionInventoryRepository } from '../prototype/postgres-identity-session-inventory.mjs';

function harness({ rows = [], rowCount = rows.length, throwAt = -1 } = {}) {
  const calls = [];
  let released = 0;
  let index = 0;
  const client = {
    async query(sql, values = []) {
      calls.push({ sql: String(sql), values, client: true });
      const current = index++;
      if (current === throwAt) throw new Error('simulated database failure');
      if (String(sql).trim() === 'BEGIN' || String(sql).trim() === 'COMMIT' ||
          String(sql).trim() === 'ROLLBACK') return { rows: [], rowCount: 0 };
      return { rows, rowCount };
    },
    release() { released += 1; }
  };
  const pool = {
    async query(sql, values = []) {
      calls.push({ sql: String(sql), values, client: false });
      const current = index++;
      if (current === throwAt) throw new Error('simulated database failure');
      return { rows, rowCount };
    },
    async connect() { calls.push({ connect: true }); return client; }
  };
  return { pool, calls, get released() { return released; } };
}

test('PostgreSQL rate-limit repository requires a query pool', () => {
  assert.throws(() => createPostgresIdentityRateLimitRepository(), /pool/);
});

test('PostgreSQL rate-limit consume is one atomic parameterized upsert statement', async () => {
  const h = harness({ rows: [{ hits: 3, blocked_until: null }] });
  const repository = createPostgresIdentityRateLimitRepository({ pool: h.pool });
  const result = await repository.consumeBucket({
    bucketHash: 'a'.repeat(64), action: 'login', dimension: 'account',
    limit: 8, windowSeconds: 900, cooldownSeconds: 1800, now: 1000
  });
  assert.deepEqual(result, { allowed: true, remaining: 5, retryAfterSeconds: 0 });
  assert.equal(h.calls.length, 1);
  assert.match(h.calls[0].sql, /INSERT INTO video_studio_identity_rate_limits/);
  assert.match(h.calls[0].sql, /ON CONFLICT \(bucket_hash\) DO UPDATE/);
  assert.match(h.calls[0].sql, /blocked_until/);
  assert.deepEqual(h.calls[0].values, ['a'.repeat(64), 'login', 'account', 1000, 900, 8, 1800]);
});

test('PostgreSQL rate-limit reports blocked decisions and retry-after', async () => {
  const h = harness({ rows: [{ hits: 9, blocked_until: 1100 }] });
  const repository = createPostgresIdentityRateLimitRepository({ pool: h.pool });
  const result = await repository.consumeBucket({
    bucketHash: 'b'.repeat(64), action: 'login', dimension: 'account',
    limit: 8, windowSeconds: 900, cooldownSeconds: 1800, now: 1000
  });
  assert.deepEqual(result, { allowed: false, remaining: 0, retryAfterSeconds: 100 });
});

test('PostgreSQL rate-limit allows a counter whose cooldown expired', async () => {
  const h = harness({ rows: [{ hits: 8, blocked_until: 900 }] });
  const repository = createPostgresIdentityRateLimitRepository({ pool: h.pool });
  const result = await repository.consumeBucket({
    bucketHash: 'c'.repeat(64), action: 'login', dimension: 'account',
    limit: 8, windowSeconds: 900, cooldownSeconds: 1800, now: 1000
  });
  assert.equal(result.allowed, true);
  assert.equal(result.retryAfterSeconds, 0);
});

test('PostgreSQL rate-limit fails closed when the database returns no row', async () => {
  const h = harness({ rows: [] });
  const repository = createPostgresIdentityRateLimitRepository({ pool: h.pool });
  await assert.rejects(repository.consumeBucket({
    bucketHash: 'a'.repeat(64), action: 'login', dimension: 'account',
    limit: 8, windowSeconds: 900, cooldownSeconds: 1800, now: 1000
  }), /no decision/);
});

test('PostgreSQL rate-limit rejects malformed digest, action, dimension and bounds before query', async () => {
  const h = harness();
  const repository = createPostgresIdentityRateLimitRepository({ pool: h.pool });
  const base = {
    bucketHash: 'a'.repeat(64), action: 'login', dimension: 'account',
    limit: 8, windowSeconds: 900, cooldownSeconds: 1800, now: 1000
  };
  await assert.rejects(repository.consumeBucket({ ...base, bucketHash: 'bad' }), /SHA-256/);
  await assert.rejects(repository.consumeBucket({ ...base, action: 'LOGIN!' }), /action/);
  await assert.rejects(repository.consumeBucket({ ...base, dimension: 'email_address' }), /dimension/);
  await assert.rejects(repository.consumeBucket({ ...base, limit: 0 }), /Limit/);
  await assert.rejects(repository.consumeBucket({ ...base, windowSeconds: 90000 }), /Window/);
  await assert.rejects(repository.consumeBucket({ ...base, cooldownSeconds: 0 }), /Cooldown/);
  assert.equal(h.calls.length, 0);
});

test('PostgreSQL rate-limit validates returned numeric counters', async () => {
  const h = harness({ rows: [{ hits: 'not-a-number', blocked_until: null }] });
  const repository = createPostgresIdentityRateLimitRepository({ pool: h.pool });
  await assert.rejects(repository.consumeBucket({
    bucketHash: 'a'.repeat(64), action: 'login', dimension: 'account',
    limit: 8, windowSeconds: 900, cooldownSeconds: 1800, now: 1000
  }), /malformed counters/);
});

test('PostgreSQL rate-limit pruning is bounded and parameterized', async () => {
  const h = harness({ rowCount: 7 });
  const repository = createPostgresIdentityRateLimitRepository({ pool: h.pool });
  const removed = await repository.pruneExpired({ now: 100000, retentionSeconds: 604800, limit: 20 });
  assert.equal(removed, 7);
  assert.match(h.calls[0].sql, /DELETE FROM video_studio_identity_rate_limits/);
  assert.match(h.calls[0].sql, /LIMIT \$3/);
  assert.deepEqual(h.calls[0].values, [100000, 604800, 20]);
});

test('PostgreSQL rate-limit pruning rejects unsafe bounds', async () => {
  const h = harness();
  const repository = createPostgresIdentityRateLimitRepository({ pool: h.pool });
  await assert.rejects(repository.pruneExpired({ now: -1 }), /Current time/);
  await assert.rejects(repository.pruneExpired({ now: 1000, retentionSeconds: 1 }), /Retention/);
  await assert.rejects(repository.pruneExpired({ now: 1000, limit: 0 }), /Prune limit/);
  assert.equal(h.calls.length, 0);
});

const event = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  eventType: 'login_succeeded',
  outcome: 'success',
  occurredAt: 1800000000,
  actorFingerprint: 'a'.repeat(64),
  accountFingerprint: 'b'.repeat(64),
  requestId: 'request-1',
  ipFingerprint: 'c'.repeat(64),
  userAgentFingerprint: 'd'.repeat(64),
  metadata: { authMethod: 'PASSWORD' }
};

test('PostgreSQL audit repository requires a connect-capable pool', () => {
  assert.throws(() => createPostgresIdentityAuditRepository(), /pool/);
});

test('PostgreSQL audit append serializes stream and stores hash-chained payload', async () => {
  const h = harness({ rows: [{ sequence: '4', event_hash: 'e'.repeat(64) }] });
  const repository = createPostgresIdentityAuditRepository({ pool: h.pool });
  const result = await repository.appendEvent(event);
  assert.equal(result.sequence, 5);
  assert.equal(result.previousHash, 'e'.repeat(64));
  assert.match(result.eventHash, /^[a-f0-9]{64}$/);
  const statements = h.calls.filter(call => typeof call.sql === 'string').map(call => call.sql.trim());
  assert.equal(statements[0], 'BEGIN');
  assert.match(statements[1], /pg_advisory_xact_lock/);
  assert.match(statements[2], /ORDER BY sequence DESC/);
  assert.match(statements[3], /INSERT INTO video_studio_identity_audit_events/);
  assert.equal(statements[4], 'COMMIT');
  assert.equal(h.released, 1);
  assert.deepEqual(h.calls[2].values, ['b'.repeat(64)]);
  assert.deepEqual(h.calls[3].values, ['b'.repeat(64)]);
  assert.equal(h.calls[4].values[6], 'e'.repeat(64));
});

test('PostgreSQL audit append starts a zero-hash chain for a new account', async () => {
  const h = harness({ rows: [] });
  const repository = createPostgresIdentityAuditRepository({ pool: h.pool });
  const result = await repository.appendEvent(event);
  assert.equal(result.sequence, 1);
  assert.equal(result.previousHash, '0'.repeat(64));
});

test('PostgreSQL audit append rolls back when insertion fails', async () => {
  const h = harness({ rows: [{ sequence: '1', event_hash: 'f'.repeat(64) }], throwAt: 3 });
  const repository = createPostgresIdentityAuditRepository({ pool: h.pool });
  await assert.rejects(repository.appendEvent(event), /simulated database failure/);
  assert.ok(h.calls.some(call => String(call.sql).trim() === 'ROLLBACK'));
  assert.equal(h.released, 1);
});

test('PostgreSQL audit append rejects malformed pseudonymous event fields before connecting', async () => {
  const h = harness();
  const repository = createPostgresIdentityAuditRepository({ pool: h.pool });
  await assert.rejects(repository.appendEvent({ ...event, actorFingerprint: 'bad' }), /malformed/);
  await assert.rejects(repository.appendEvent({ ...event, eventType: 'password_logged' }), /malformed/);
  await assert.rejects(repository.appendEvent({ ...event, occurredAt: -1 }), /malformed/);
  assert.equal(h.calls.length, 0);
});

test('PostgreSQL audit append rejects malformed chain head and rolls back', async () => {
  const h = harness({ rows: [{ sequence: '0', event_hash: 'invalid' }] });
  const repository = createPostgresIdentityAuditRepository({ pool: h.pool });
  await assert.rejects(repository.appendEvent(event), /chain head is malformed/);
  assert.ok(h.calls.some(call => String(call.sql).trim() === 'ROLLBACK'));
});

test('PostgreSQL audit list is parameterized and ordered by sequence', async () => {
  const h = harness({ rows: [{
    id: event.id, stream_fingerprint: 'b'.repeat(64), sequence: '2',
    event_type: 'login_succeeded', occurred_at: '1800000000',
    event_payload: event, previous_hash: 'a'.repeat(64), event_hash: 'c'.repeat(64)
  }] });
  const repository = createPostgresIdentityAuditRepository({ pool: h.pool });
  const rows = await repository.listEvents({
    streamFingerprint: 'b'.repeat(64), afterSequence: 1, limit: 20
  });
  assert.equal(rows[0].sequence, 2);
  assert.deepEqual(h.calls[0].values, ['b'.repeat(64), 1, 20]);
  assert.match(h.calls[0].sql, /ORDER BY sequence ASC/);
  assert.match(h.calls[0].sql, /LIMIT \$3/);
});

test('PostgreSQL audit list validates cursor and limit before query', async () => {
  const h = harness();
  const repository = createPostgresIdentityAuditRepository({ pool: h.pool });
  await assert.rejects(repository.listEvents({ streamFingerprint: 'bad' }), /fingerprint/);
  await assert.rejects(repository.listEvents({ streamFingerprint: 'a'.repeat(64), afterSequence: -1 }), /bounds/);
  await assert.rejects(repository.listEvents({ streamFingerprint: 'a'.repeat(64), limit: 501 }), /bounds/);
  assert.equal(h.calls.length, 0);
});

test('PostgreSQL session inventory requires a query pool', () => {
  assert.throws(() => createPostgresIdentitySessionInventoryRepository(), /pool/);
});

test('PostgreSQL session inventory lists only active sessions for exact issuer and subject', async () => {
  const h = harness({ rows: [{
    id: 'session-1', created_at: '100', expires_at: '200', last_seen_at: '150',
    metadata: { deviceLabel: 'Pixel', platform: 'Android', browser: 'Chrome', secret: 'must-not-return' }
  }] });
  const repository = createPostgresIdentitySessionInventoryRepository({ pool: h.pool });
  const rows = await repository.listActiveSessionsForSubject({
    issuer: 'https://identity.test', subject: 'account-1', now: 160, limit: 25
  });
  assert.equal(rows[0].id, 'session-1');
  assert.equal(rows[0].deviceLabel, 'Pixel');
  assert.equal(Object.hasOwn(rows[0], 'secret'), false);
  assert.deepEqual(h.calls[0].values, ['https://identity.test', 'account-1', 160, 25]);
  assert.match(h.calls[0].sql, /issuer = \$1 AND subject = \$2/);
  assert.match(h.calls[0].sql, /revoked_at IS NULL AND expires_at > to_timestamp\(\$3\)/);
});

test('PostgreSQL session inventory bounds list pages and required identity context', async () => {
  const h = harness();
  const repository = createPostgresIdentitySessionInventoryRepository({ pool: h.pool });
  await assert.rejects(repository.listActiveSessionsForSubject({
    issuer: '', subject: 'account-1', now: 1, limit: 10
  }), /Issuer/);
  await assert.rejects(repository.listActiveSessionsForSubject({
    issuer: 'https://identity.test', subject: 'account-1', now: 1, limit: 101
  }), /1..100/);
  assert.equal(h.calls.length, 0);
});

test('PostgreSQL session inventory revokes a session only within owner scope', async () => {
  const h = harness({ rowCount: 1 });
  const repository = createPostgresIdentitySessionInventoryRepository({ pool: h.pool });
  assert.equal(await repository.revokeSessionForSubject({
    issuer: 'https://identity.test', subject: 'account-1',
    sessionId: 'session-1', revokedAt: 200
  }), true);
  assert.deepEqual(h.calls[0].values, ['https://identity.test', 'account-1', 'session-1', 200]);
  assert.match(h.calls[0].sql, /issuer = \$1 AND subject = \$2 AND id = \$3/);
});

test('PostgreSQL session inventory can revoke other sessions without revoking current device', async () => {
  const h = harness({ rowCount: 3 });
  const repository = createPostgresIdentitySessionInventoryRepository({ pool: h.pool });
  assert.equal(await repository.revokeOtherSessionsForSubject({
    issuer: 'https://identity.test', subject: 'account-1',
    currentSessionId: 'session-current', revokedAt: 300
  }), 3);
  assert.match(h.calls[0].sql, /id <> \$3/);
  assert.match(h.calls[0].sql, /expires_at > to_timestamp\(\$4\)/);
  assert.deepEqual(h.calls[0].values, ['https://identity.test', 'account-1', 'session-current', 300]);
});

test('PostgreSQL session inventory supports account-wide revocation', async () => {
  const h = harness({ rowCount: 4 });
  const repository = createPostgresIdentitySessionInventoryRepository({ pool: h.pool });
  assert.equal(await repository.revokeAllSessionsForSubject({
    issuer: 'https://identity.test', subject: 'account-1', revokedAt: 400
  }), 4);
  assert.match(h.calls[0].sql, /issuer = \$1 AND subject = \$2 AND revoked_at IS NULL/);
});

test('PostgreSQL session inventory validates values before SQL', async () => {
  const h = harness();
  const repository = createPostgresIdentitySessionInventoryRepository({ pool: h.pool });
  await assert.rejects(repository.revokeSessionForSubject({
    issuer: '', subject: 'account-1', sessionId: 'session-1', revokedAt: 1
  }), /Issuer/);
  await assert.rejects(repository.revokeOtherSessionsForSubject({
    issuer: 'https://identity.test', subject: 'account-1',
    currentSessionId: 'session-1', revokedAt: -1
  }), /non-negative/);
  assert.equal(h.calls.length, 0);
});
