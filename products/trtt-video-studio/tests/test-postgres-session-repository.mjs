import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresSessionRepository } from '../prototype/postgres-session-repository.mjs';

function poolFixture({ rows = [] } = {}) {
  const calls = [];
  const client = {
    async query(sql, params = []) {
      calls.push({ sql, params });
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [], rowCount: 0 };
      if (sql.includes('UPDATE video_studio_sessions') && sql.includes('RETURNING issuer')) {
        const consumed = rows.splice(0, 1);
        return { rows: consumed, rowCount: consumed.length };
      }
      if (sql.includes('INSERT INTO video_studio_sessions')) {
        return { rows: [{ id: 'session-1', issuer: 'issuer-a', subject: 'user-a', created_at: '100', expires_at: '200', metadata: {} }], rowCount: 1 };
      }
      if (sql.includes('RETURNING id')) return { rows: [{ id: 'session-1' }], rowCount: 1 };
      if (sql.includes('SELECT id, issuer')) return { rows: [{ id: 'session-1', issuer: 'issuer-a', subject: 'user-a', created_at: '100', expires_at: '200', revoked_at: null, last_seen_at: null, metadata: {} }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    },
    release() { calls.push({ released: true }); }
  };
  return {
    calls,
    pool: {
      async connect() { return client; },
      async query(sql, params) { return client.query(sql, params); }
    }
  };
}

test('repository validates a PostgreSQL pool dependency', () => {
  assert.throws(() => createPostgresSessionRepository({ pool: {} }), /connect/);
});

test('insert uses a transaction and parameterized values', async () => {
  const { pool, calls } = poolFixture();
  const repo = createPostgresSessionRepository({ pool });
  const row = await repo.insertSession({ tokenHash: 'a'.repeat(64), issuer: 'issuer-a', subject: 'user-a', createdAt: 100, expiresAt: 200, metadata: {} });
  assert.equal(row.id, 'session-1');
  assert.equal(calls[0].sql, 'BEGIN');
  const insert = calls.find(call => call.sql?.includes('INSERT INTO video_studio_sessions'));
  assert.ok(insert);
  assert.equal(insert.params[0], 'a'.repeat(64));
  assert.equal(calls.at(-2).sql, 'COMMIT');
  assert.equal(calls.at(-1).released, true);
});

test('lookup is parameterized and filters expired or revoked sessions in SQL', async () => {
  const { pool, calls } = poolFixture();
  const repo = createPostgresSessionRepository({ pool });
  const row = await repo.findActiveSessionByTokenHash({ tokenHash: 'b'.repeat(64), now: 150 });
  assert.equal(row.subject, 'user-a');
  assert.match(calls[0].sql, /revoked_at IS NULL AND expires_at > to_timestamp/);
  assert.deepEqual(calls[0].params, ['b'.repeat(64), 150]);
});

test('rotation consumes old token and inserts replacement in one transaction', async () => {
  const { pool, calls } = poolFixture({ rows: [{ issuer: 'issuer-a', subject: 'user-a', metadata: {} }] });
  const repo = createPostgresSessionRepository({ pool });
  const result = await repo.consumeAndRotateSession({ oldTokenHash: 'c'.repeat(64), newTokenHash: 'd'.repeat(64), now: 100, expiresAt: 200 });
  assert.equal(result.consumed, true);
  assert.equal(result.session.id, 'session-1');
  assert.equal(calls[0].sql, 'BEGIN');
  assert.ok(calls.some(call => call.sql?.includes('UPDATE video_studio_sessions')));
  assert.ok(calls.some(call => call.sql?.includes('INSERT INTO video_studio_sessions')));
  assert.equal(calls.at(-2).sql, 'COMMIT');
});

test('rotation rolls back and releases client when replacement insert fails', async () => {
  const calls = [];
  const client = {
    async query(sql) {
      calls.push(sql);
      if (sql === 'BEGIN' || sql === 'ROLLBACK') return { rows: [], rowCount: 0 };
      if (sql.includes('UPDATE')) return { rows: [{ issuer: 'issuer-a', subject: 'user-a', metadata: {} }], rowCount: 1 };
      throw new Error('simulated insert failure');
    },
    release() { calls.push('RELEASE'); }
  };
  const pool = { async connect() { return client; }, async query() { return { rows: [], rowCount: 0 }; } };
  const repo = createPostgresSessionRepository({ pool });
  await assert.rejects(repo.consumeAndRotateSession({ oldTokenHash: 'e'.repeat(64), newTokenHash: 'f'.repeat(64), now: 100, expiresAt: 200 }), /simulated insert failure/);
  assert.ok(calls.includes('ROLLBACK'));
  assert.equal(calls.at(-1), 'RELEASE');
});


test('subject-wide revocation is issuer-scoped and touches only active sessions', async () => {
  const { pool, calls } = poolFixture();
  const repo = createPostgresSessionRepository({ pool });
  const count = await repo.revokeAllSessionsForSubject({
    issuer: 'https://identity.example.test',
    subject: 'account-1',
    revokedAt: 1800000000
  });
  assert.equal(count, 1);
  assert.match(calls[0].sql, /issuer = \$1 AND subject = \$2 AND revoked_at IS NULL/);
  assert.match(calls[0].sql, /expires_at > to_timestamp\(\$3\)/);
  assert.deepEqual(calls[0].params, ['https://identity.example.test', 'account-1', 1800000000]);
});
