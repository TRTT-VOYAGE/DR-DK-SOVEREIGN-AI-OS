import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresIdentityRepository } from '../prototype/postgres-identity-repository.mjs';

function poolFixture({ accountRows = [], challengeRows = [], rowCount = 1 } = {}) {
  const calls = [];
  const pool = {
    async query(sql, params = []) {
      calls.push({ sql, params });
      if (sql.includes('INSERT INTO video_studio_accounts')) {
        return { rows: accountRows, rowCount };
      }
      if (sql.includes('SELECT') && sql.includes('video_studio_accounts')) {
        return { rows: accountRows, rowCount: accountRows.length };
      }
      if (sql.includes('last_login_at')) return { rows: [{ id: 'account-1' }], rowCount: 1 };
      if (sql.includes('UPDATE video_studio_accounts') && sql.includes('RETURNING')) {
        return { rows: accountRows, rowCount };
      }
      if (sql.includes('UPDATE video_studio_accounts')) return { rows: [], rowCount };
      if (sql.includes('INSERT INTO video_studio_identity_challenges')) {
        return { rows: [{ id: 'challenge-1' }], rowCount };
      }
      if (sql.includes('UPDATE video_studio_identity_challenges')) {
        return { rows: challengeRows, rowCount: challengeRows.length };
      }
      return { rows: [], rowCount: 0 };
    }
  };
  return { pool, calls };
}

const accountRow = {
  id: 'account-1',
  email: 'creator@example.com',
  password_hash: 'argon2id$encoded-value',
  status: 'active',
  email_verified_at: '1800000000',
  created_at: '1799990000',
  updated_at: '1800000000',
  last_login_at: null
};

const challengeRow = {
  account_id: 'account-1',
  purpose: 'verification',
  token_hash: 'a'.repeat(64),
  created_at: '1799990000',
  expires_at: '1800003600',
  consumed_at: '1800000000'
};

test('repository requires a PostgreSQL query pool', () => {
  assert.throws(() => createPostgresIdentityRepository({ pool: {} }), /query pool/);
});

test('account creation uses parameterized values and returns a safe mapped row', async () => {
  const { pool, calls } = poolFixture({ accountRows: [accountRow] });
  const repository = createPostgresIdentityRepository({ pool });
  const account = await repository.accounts.createAccount({
    email: 'creator@example.com',
    passwordHash: 'argon2id$encoded-value',
    status: 'active',
    createdAt: 1799990000,
    updatedAt: 1800000000
  });
  assert.equal(account.id, 'account-1');
  assert.equal(account.passwordHash, 'argon2id$encoded-value');
  assert.equal(calls[0].params[0], 'creator@example.com');
  assert.equal(calls[0].params[1], 'argon2id$encoded-value');
  assert.match(calls[0].sql, /VALUES \(\$1, \$2, \$3/);
});

test('account lookup by email and id is parameterized', async () => {
  const { pool, calls } = poolFixture({ accountRows: [accountRow] });
  const repository = createPostgresIdentityRepository({ pool });
  const byEmail = await repository.accounts.findAccountByEmail({ email: 'creator@example.com' });
  const byId = await repository.accounts.findAccountById({ accountId: 'account-1' });
  assert.equal(byEmail.email, 'creator@example.com');
  assert.equal(byId.id, 'account-1');
  assert.deepEqual(calls.map(call => call.params), [['creator@example.com'], ['account-1']]);
});

test('password update only changes active accounts', async () => {
  const { pool, calls } = poolFixture({ accountRows: [accountRow] });
  const repository = createPostgresIdentityRepository({ pool });
  await repository.accounts.updatePasswordHash({
    accountId: 'account-1',
    passwordHash: 'argon2id$new-hash-value',
    changedAt: 1800000100
  });
  assert.match(calls[0].sql, /WHERE id = \$1 AND status = 'active'/);
  assert.deepEqual(calls[0].params, ['account-1', 'argon2id$new-hash-value', 1800000100]);
});

test('email verification is a conditional pending-to-active transition', async () => {
  const { pool, calls } = poolFixture({ accountRows: [accountRow] });
  const repository = createPostgresIdentityRepository({ pool });
  await repository.accounts.markEmailVerified({
    accountId: 'account-1',
    verifiedAt: 1800000100,
    expectedStatus: 'pending_verification'
  });
  assert.match(calls[0].sql, /status = 'pending_verification'/);
  assert.match(calls[0].sql, /email_verified_at IS NULL/);
});

test('status updates require the expected current state', async () => {
  const { pool, calls } = poolFixture({ accountRows: [accountRow] });
  const repository = createPostgresIdentityRepository({ pool });
  await repository.accounts.setAccountStatus({
    accountId: 'account-1',
    status: 'deactivated',
    changedAt: 1800000100,
    expectedStatus: 'active'
  });
  assert.match(calls[0].sql, /WHERE id = \$1 AND status = \$4/);
  assert.deepEqual(calls[0].params, ['account-1', 'deactivated', 1800000100, 'active']);
});

test('login timestamp update is scoped to active verified accounts', async () => {
  const { pool, calls } = poolFixture();
  const repository = createPostgresIdentityRepository({ pool });
  const updated = await repository.accounts.touchLogin({ accountId: 'account-1', lastLoginAt: 1800000100 });
  assert.equal(updated, true);
  assert.match(calls[0].sql, /status = 'active' AND email_verified_at IS NOT NULL/);
});

test('challenge insertion stores only a validated token digest', async () => {
  const { pool, calls } = poolFixture();
  const repository = createPostgresIdentityRepository({ pool });
  const inserted = await repository.challenges.insertChallenge({
    accountId: 'account-1',
    purpose: 'password_reset',
    tokenHash: 'b'.repeat(64),
    createdAt: 1800000000,
    expiresAt: 1800000600
  });
  assert.equal(inserted, true);
  assert.deepEqual(calls[0].params, ['account-1', 'password_reset', 'b'.repeat(64), 1800000000, 1800000600]);
  assert.equal(calls[0].params.includes('raw-secret-token'), false);
});

test('challenge consumption is purpose-bound, unexpired and atomic in one update', async () => {
  const { pool, calls } = poolFixture({ challengeRows: [challengeRow] });
  const repository = createPostgresIdentityRepository({ pool });
  const result = await repository.challenges.consumeChallenge({
    tokenHash: 'a'.repeat(64),
    purpose: 'verification',
    consumedAt: 1800000000,
    requireUnexpiredAt: 1799999999
  });
  assert.equal(result.accountId, 'account-1');
  assert.match(calls[0].sql, /consumed_at IS NULL AND expires_at > to_timestamp\(\$4\)/);
  assert.deepEqual(calls[0].params, ['a'.repeat(64), 'verification', 1800000000, 1799999999]);
});

test('challenge consumption returns null when no unconsumed row matches', async () => {
  const { pool } = poolFixture({ challengeRows: [], rowCount: 0 });
  const repository = createPostgresIdentityRepository({ pool });
  const result = await repository.challenges.consumeChallenge({
    tokenHash: 'c'.repeat(64),
    purpose: 'password_reset',
    consumedAt: 1800000000,
    requireUnexpiredAt: 1800000000
  });
  assert.equal(result, null);
});

test('repository rejects invalid hashes, purpose values and timestamps', async () => {
  const { pool } = poolFixture();
  const repository = createPostgresIdentityRepository({ pool });
  await assert.rejects(repository.challenges.insertChallenge({
    accountId: 'account-1',
    purpose: 'unknown',
    tokenHash: 'd'.repeat(64),
    createdAt: 10,
    expiresAt: 20
  }), /purpose/);
  await assert.rejects(repository.challenges.insertChallenge({
    accountId: 'account-1',
    purpose: 'verification',
    tokenHash: 'not-a-digest',
    createdAt: 10,
    expiresAt: 20
  }), /SHA-256/);
  await assert.rejects(repository.challenges.insertChallenge({
    accountId: 'account-1',
    purpose: 'verification',
    tokenHash: 'e'.repeat(64),
    createdAt: 20,
    expiresAt: 20
  }), /expiry/);
});
