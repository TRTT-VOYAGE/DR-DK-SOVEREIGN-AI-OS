import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresIdentityAtomicLifecycle } from '../prototype/postgres-identity-atomic-lifecycle.mjs';

function accountRow(overrides = {}) {
  return {
    id: 'account-1', email: 'creator@example.test', password_hash: 'argon2id$encoded',
    status: 'active', email_verified_at: '1800000000',
    created_at: '1700000000', updated_at: '1800000000', last_login_at: null,
    ...overrides
  };
}

function harness(responses = [], { throwAt = -1 } = {}) {
  const calls = [];
  let index = 0;
  let released = 0;
  const client = {
    async query(sql, values = []) {
      calls.push({ sql: String(sql), values });
      const trimmed = String(sql).trim();
      if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(trimmed)) return { rows: [], rowCount: 0 };
      const current = index++;
      if (current === throwAt) throw new Error('simulated SQL failure');
      return responses[current] ?? { rows: [], rowCount: 0 };
    },
    release() { released += 1; }
  };
  return {
    pool: { async connect() { return client; } },
    calls,
    get released() { return released; }
  };
}

test('atomic identity lifecycle requires a connect-capable PostgreSQL pool', () => {
  assert.throws(() => createPostgresIdentityAtomicLifecycle(), /pool/);
  assert.throws(() => createPostgresIdentityAtomicLifecycle({ pool: { query() {} } }), /pool/);
});

test('email verification consumes challenge and activates account in one transaction', async () => {
  const h = harness([
    { rows: [{ account_id: 'account-1', status: 'pending_verification' }], rowCount: 1 },
    { rows: [{ id: 'challenge-1' }], rowCount: 1 },
    { rows: [accountRow({ status: 'active', email_verified_at: '1800000010' })], rowCount: 1 }
  ]);
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  const result = await repository.verifyEmailChallenge({
    tokenHash: 'a'.repeat(64), verifiedAt: 1_800_000_010
  });
  assert.equal(result.id, 'account-1');
  assert.equal(result.status, 'active');
  assert.equal(result.emailVerifiedAt, 1800000010);
  const statements = h.calls.map(call => call.sql.trim());
  assert.equal(statements[0], 'BEGIN');
  assert.match(statements[1], /FOR UPDATE OF challenge, account/);
  assert.match(statements[2], /UPDATE video_studio_identity_challenges/);
  assert.match(statements[3], /UPDATE video_studio_accounts/);
  assert.equal(statements[4], 'COMMIT');
  assert.equal(h.released, 1);
});

test('email verification returns null for missing, expired, consumed or non-pending challenge', async () => {
  const h = harness([{ rows: [], rowCount: 0 }]);
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  assert.equal(await repository.verifyEmailChallenge({
    tokenHash: 'a'.repeat(64), verifiedAt: 100
  }), null);
  assert.equal(h.calls.at(-1).sql.trim(), 'COMMIT');
});

test('email verification rolls back when challenge consumption races', async () => {
  const h = harness([
    { rows: [{ account_id: 'account-1' }], rowCount: 1 },
    { rows: [], rowCount: 0 }
  ]);
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  await assert.rejects(repository.verifyEmailChallenge({
    tokenHash: 'a'.repeat(64), verifiedAt: 100
  }), /concurrently consumed/);
  assert.equal(h.calls.at(-1).sql.trim(), 'ROLLBACK');
});

test('password reset consumes challenge, updates hash and revokes sessions atomically', async () => {
  const h = harness([
    { rows: [{ account_id: 'account-1' }], rowCount: 1 },
    { rows: [{ id: 'challenge-1' }], rowCount: 1 },
    { rows: [{ id: 'account-1' }], rowCount: 1 },
    { rows: [], rowCount: 2 }
  ]);
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  const result = await repository.completePasswordReset({
    tokenHash: 'b'.repeat(64), passwordHash: 'argon2id$new-hash',
    changedAt: 1_800_000_100, issuer: 'https://identity.trttvoyage.test'
  });
  assert.deepEqual(result, { accountId: 'account-1', changedAt: 1_800_000_100 });
  assert.match(h.calls[1].sql, /purpose = 'password_reset'/);
  assert.match(h.calls[2].sql, /UPDATE video_studio_identity_challenges/);
  assert.match(h.calls[3].sql, /UPDATE video_studio_accounts/);
  assert.match(h.calls[4].sql, /UPDATE video_studio_sessions/);
  assert.deepEqual(h.calls[4].values, ['https://identity.trttvoyage.test', 'account-1', 1_800_000_100]);
  assert.equal(h.calls.at(-1).sql.trim(), 'COMMIT');
});

test('password reset returns null for a missing or ineligible account challenge', async () => {
  const h = harness([{ rows: [], rowCount: 0 }]);
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  assert.equal(await repository.completePasswordReset({
    tokenHash: 'c'.repeat(64), passwordHash: 'argon2id$new',
    changedAt: 100, issuer: 'https://identity.trttvoyage.test'
  }), null);
  assert.equal(h.calls.at(-1).sql.trim(), 'COMMIT');
});

test('password reset rolls back challenge consumption when account update fails', async () => {
  const h = harness([
    { rows: [{ account_id: 'account-1' }], rowCount: 1 },
    { rows: [{ id: 'challenge-1' }], rowCount: 1 },
    { rows: [], rowCount: 0 }
  ]);
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  await assert.rejects(repository.completePasswordReset({
    tokenHash: 'd'.repeat(64), passwordHash: 'argon2id$new',
    changedAt: 100, issuer: 'https://identity.trttvoyage.test'
  }), /Account password state changed/);
  assert.equal(h.calls.at(-1).sql.trim(), 'ROLLBACK');
});

test('password reset rolls back password update when session revocation fails', async () => {
  const h = harness([
    { rows: [{ account_id: 'account-1' }], rowCount: 1 },
    { rows: [{ id: 'challenge-1' }], rowCount: 1 },
    { rows: [{ id: 'account-1' }], rowCount: 1 }
  ], { throwAt: 3 });
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  await assert.rejects(repository.completePasswordReset({
    tokenHash: 'e'.repeat(64), passwordHash: 'argon2id$new',
    changedAt: 100, issuer: 'https://identity.trttvoyage.test'
  }), /simulated SQL failure/);
  assert.equal(h.calls.at(-1).sql.trim(), 'ROLLBACK');
});

test('authenticated password change uses expected hash compare-and-swap and revokes sessions', async () => {
  const h = harness([
    { rows: [{ id: 'account-1' }], rowCount: 1 },
    { rows: [], rowCount: 2 }
  ]);
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  const result = await repository.changePasswordAndRevokeSessions({
    accountId: 'account-1',
    expectedPasswordHash: 'argon2id$old',
    passwordHash: 'argon2id$new',
    changedAt: 200,
    issuer: 'https://identity.trttvoyage.test'
  });
  assert.equal(result, true);
  assert.match(h.calls[1].sql, /password_hash = \$2/);
  assert.deepEqual(h.calls[1].values, ['account-1', 'argon2id$old', 'argon2id$new', 200]);
  assert.match(h.calls[2].sql, /UPDATE video_studio_sessions/);
  assert.equal(h.calls.at(-1).sql.trim(), 'COMMIT');
});

test('authenticated password change rejects stale expected hash and rolls back', async () => {
  const h = harness([{ rows: [], rowCount: 0 }]);
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  await assert.rejects(repository.changePasswordAndRevokeSessions({
    accountId: 'account-1', expectedPasswordHash: 'argon2id$stale',
    passwordHash: 'argon2id$new', changedAt: 200,
    issuer: 'https://identity.trttvoyage.test'
  }), error => error.code === 'PASSWORD_CHANGE_CONFLICT');
  assert.equal(h.calls.at(-1).sql.trim(), 'ROLLBACK');
});

test('account deactivation and session revocation share one transaction', async () => {
  const h = harness([
    { rows: [accountRow({ status: 'deactivated', updated_at: '300' })], rowCount: 1 },
    { rows: [], rowCount: 4 }
  ]);
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  const result = await repository.deactivateAccountAndRevokeSessions({
    accountId: 'account-1', changedAt: 300,
    issuer: 'https://identity.trttvoyage.test'
  });
  assert.equal(result.status, 'deactivated');
  assert.match(h.calls[1].sql, /status = 'deactivated'/);
  assert.match(h.calls[2].sql, /UPDATE video_studio_sessions/);
  assert.equal(h.calls.at(-1).sql.trim(), 'COMMIT');
});

test('account deactivation returns null when account is no longer active', async () => {
  const h = harness([{ rows: [], rowCount: 0 }]);
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  assert.equal(await repository.deactivateAccountAndRevokeSessions({
    accountId: 'account-1', changedAt: 300,
    issuer: 'https://identity.trttvoyage.test'
  }), null);
  assert.equal(h.calls.at(-1).sql.trim(), 'COMMIT');
});

test('atomic lifecycle rejects malformed identifiers, hashes, timestamps and issuer', async () => {
  const h = harness();
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  await assert.rejects(repository.verifyEmailChallenge({ tokenHash: 'bad', verifiedAt: 1 }), /SHA-256/);
  await assert.rejects(repository.completePasswordReset({
    tokenHash: 'a'.repeat(64), passwordHash: '', changedAt: 1, issuer: 'https://identity.test'
  }), /Password hash/);
  await assert.rejects(repository.changePasswordAndRevokeSessions({
    accountId: 'account-1', expectedPasswordHash: 'old', passwordHash: 'new',
    changedAt: -1, issuer: 'https://identity.test'
  }), /non-negative/);
  await assert.rejects(repository.deactivateAccountAndRevokeSessions({
    accountId: 'account-1', changedAt: 1, issuer: 'http://identity.test'
  }), /HTTPS/);
  assert.equal(h.calls.length, 0);
});

test('atomic lifecycle releases clients and preserves original errors on rollback failure', async () => {
  const h = harness([], { throwAt: 0 });
  const repository = createPostgresIdentityAtomicLifecycle({ pool: h.pool });
  await assert.rejects(repository.verifyEmailChallenge({
    tokenHash: 'a'.repeat(64), verifiedAt: 100
  }), /simulated SQL failure/);
  assert.equal(h.calls.at(-1).sql.trim(), 'ROLLBACK');
  assert.equal(h.released, 1);
});
