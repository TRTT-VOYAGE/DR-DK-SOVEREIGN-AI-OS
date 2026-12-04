import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdentityOutboxMailer, createIdentityOutboxWorker } from '../prototype/identity-email-outbox.mjs';
import { createPostgresIdentityOutboxRepository } from '../prototype/postgres-identity-outbox-repository.mjs';

const TOKEN = 'B'.repeat(43);

function mailerFixture() {
  const messages = [];
  const repository = {
    async enqueueMessage(input) { messages.push(structuredClone(input)); return true; }
  };
  const encryptor = {
    async seal({ plaintext, context }) {
      return { keyId: 'kms-key-v1', ciphertext: Buffer.from(JSON.stringify({ plaintext, context })).toString('base64url') };
    }
  };
  const mailer = createIdentityOutboxMailer({ repository, encryptor, clock: () => 1_800_000_000_000 });
  return { mailer, messages };
}

function workerFixture(options = {}) {
  const delivered = [];
  const state = { delivered: [], retried: [], dead: [] };
  const repository = {
    async claimMessages() { return options.rows ?? []; },
    async markDelivered(input) { state.delivered.push(input); },
    async rescheduleMessage(input) { state.retried.push(input); },
    async markDeadLetter(input) { state.dead.push(input); }
  };
  const encryptor = {
    async open({ ciphertext, context }) {
      if (options.openError) throw options.openError;
      const decoded = JSON.parse(Buffer.from(ciphertext, 'base64url').toString('utf8'));
      assert.deepEqual(decoded.context, context);
      return { plaintext: decoded.plaintext };
    }
  };
  const delivery = {
    async sendVerification(input) {
      delivered.push(['verification', input]);
      if (options.deliveryError) throw options.deliveryError;
    },
    async sendPasswordReset(input) {
      delivered.push(['password_reset', input]);
      if (options.deliveryError) throw options.deliveryError;
    }
  };
  const worker = createIdentityOutboxWorker({
    repository, encryptor, delivery, clock: () => 1_800_000_000_000,
    batchSize: options.batchSize ?? 10, maxAttempts: options.maxAttempts ?? 3,
    backoffBaseSeconds: 10, backoffMaxSeconds: 100
  });
  return { worker, state, delivered };
}

function row(overrides = {}) {
  const accountId = 'account-1';
  const purpose = 'verification';
  const context = { product: 'trtt-video-studio', accountId, purpose, schema: 1 };
  const plaintext = JSON.stringify({
    accountId, purpose, email: 'creator@example.com', token: TOKEN, expiresAt: 1_800_003_600
  });
  return {
    id: 'outbox-1', accountId, purpose, keyId: 'kms-key-v1',
    ciphertext: Buffer.from(JSON.stringify({ plaintext, context })).toString('base64url'),
    attempts: 1, leaseToken: 'lease-1', ...overrides
  };
}

test('outbox mailer encrypts token payload and stores only ciphertext envelope', async () => {
  const f = mailerFixture();
  await f.mailer.sendVerification({
    account: { id: 'account-1', email: 'creator@example.com' },
    token: TOKEN, expiresAt: 1_800_003_600
  });
  assert.equal(f.messages.length, 1);
  assert.equal(f.messages[0].purpose, 'verification');
  assert.equal(f.messages[0].keyId, 'kms-key-v1');
  assert.equal(f.messages[0].ciphertext.includes(TOKEN), false);
  assert.equal(Object.hasOwn(f.messages[0], 'token'), false);
  assert.equal(f.messages[0].attempts, 0);
});

test('outbox mailer binds encryption context to account and purpose', async () => {
  let context;
  const repository = { async enqueueMessage() {} };
  const encryptor = {
    async seal(input) { context = input.context; return { keyId: 'key-1', ciphertext: 'sealed' }; }
  };
  const mailer = createIdentityOutboxMailer({ repository, encryptor });
  await mailer.sendPasswordReset({
    account: { id: 'account-7', email: 'seven@example.com' },
    token: TOKEN, expiresAt: 1_800_000_600
  });
  assert.deepEqual(context, {
    product: 'trtt-video-studio', accountId: 'account-7', purpose: 'password_reset', schema: 1
  });
});

test('outbox mailer rejects malformed account, token and expiry before persistence', async () => {
  const f = mailerFixture();
  await assert.rejects(f.mailer.sendVerification({
    account: { id: 'account-1', email: 'a@example.com' }, token: 'raw', expiresAt: 10
  }), /malformed/);
  await assert.rejects(f.mailer.sendPasswordReset({
    account: { id: 'account-1', email: 'a@example.com' }, token: TOKEN, expiresAt: -1
  }), /non-negative/);
  assert.equal(f.messages.length, 0);
});

test('outbox mailer rejects invalid encryption envelopes', async () => {
  const mailer = createIdentityOutboxMailer({
    repository: { async enqueueMessage() { throw new Error('must not persist'); } },
    encryptor: { async seal() { return { keyId: '', ciphertext: '' }; } }
  });
  await assert.rejects(mailer.sendVerification({
    account: { id: 'account-1', email: 'a@example.com' }, token: TOKEN, expiresAt: 100
  }), /invalid authenticated envelope/);
});

test('worker delivers verification messages and marks the exact lease delivered', async () => {
  const f = workerFixture({ rows: [row()] });
  const result = await f.worker.runOnce();
  assert.deepEqual(result, { claimed: 1, delivered: 1, retry: 0, deadLetter: 0 });
  assert.equal(f.delivered[0][0], 'verification');
  assert.equal(f.delivered[0][1].token, TOKEN);
  assert.equal(f.delivered[0][1].idempotencyKey, 'outbox-1');
  assert.deepEqual(f.state.delivered, [{
    id: 'outbox-1', leaseToken: 'lease-1', deliveredAt: 1_800_000_000
  }]);
});

test('worker dispatches password reset messages to the matching delivery method', async () => {
  const accountId = 'account-1';
  const purpose = 'password_reset';
  const context = { product: 'trtt-video-studio', accountId, purpose, schema: 1 };
  const plaintext = JSON.stringify({ accountId, purpose, email: 'a@example.com', token: TOKEN, expiresAt: 1_800_000_600 });
  const f = workerFixture({ rows: [row({
    purpose,
    ciphertext: Buffer.from(JSON.stringify({ plaintext, context })).toString('base64url')
  })] });
  const result = await f.worker.runOnce();
  assert.equal(result.delivered, 1);
  assert.equal(f.delivered[0][0], 'password_reset');
});

test('worker retries provider errors with bounded exponential delay and safe error code', async () => {
  const f = workerFixture({ rows: [row({ attempts: 2 })], deliveryError: Object.assign(new Error('private provider response'), { code: 'TEMPORARY_FAILURE' }) });
  const result = await f.worker.runOnce();
  assert.equal(result.retry, 1);
  assert.deepEqual(f.state.retried, [{
    id: 'outbox-1', leaseToken: 'lease-1',
    availableAt: 1_800_000_020, errorCode: 'TEMPORARY_FAILURE'
  }]);
  assert.equal(JSON.stringify(f.state).includes('private provider response'), false);
});

test('worker dead-letters after the configured attempt ceiling', async () => {
  const f = workerFixture({ rows: [row({ attempts: 3 })], maxAttempts: 3, deliveryError: new Error('provider down') });
  const result = await f.worker.runOnce();
  assert.equal(result.deadLetter, 1);
  assert.deepEqual(f.state.dead, [{
    id: 'outbox-1', leaseToken: 'lease-1',
    failedAt: 1_800_000_000, errorCode: 'DELIVERY_FAILED'
  }]);
  assert.equal(f.state.retried.length, 0);
});

test('worker dead-letters authentication/decryption failures without exposing payload', async () => {
  const f = workerFixture({ rows: [row({ attempts: 1 })], openError: new Error('ciphertext details'), maxAttempts: 1 });
  const result = await f.worker.runOnce();
  assert.equal(result.deadLetter, 1);
  assert.equal(f.state.dead[0].errorCode, 'DELIVERY_FAILED');
});

test('worker refuses malformed claimed rows and oversized batches', async () => {
  const malformed = workerFixture({ rows: [{ id: 'x' }] });
  await assert.rejects(malformed.worker.runOnce(), /malformed leased message/);
  const oversized = workerFixture({ rows: Array.from({ length: 11 }, (_, i) => row({ id: 'id-' + i })) });
  await assert.rejects(oversized.worker.runOnce(), /invalid claim batch/);
});

test('worker validates operational bounds', () => {
  const repository = { claimMessages() {}, markDelivered() {}, rescheduleMessage() {}, markDeadLetter() {} };
  const encryptor = { open() {} };
  const delivery = { sendVerification() {}, sendPasswordReset() {} };
  assert.throws(() => createIdentityOutboxWorker({ repository, encryptor, delivery, batchSize: 101 }), /batchSize/);
  assert.throws(() => createIdentityOutboxWorker({ repository, encryptor, delivery, leaseSeconds: 5 }), /leaseSeconds/);
  assert.throws(() => createIdentityOutboxWorker({ repository, encryptor, delivery, maxAttempts: 0 }), /maxAttempts/);
});

function poolFixture({ rows = [], rowCount = rows.length } = {}) {
  const calls = [];
  const client = {
    async query(sql, params = []) {
      calls.push({ sql, params, client: true });
      if (/RETURNING outbox\.id, outbox\.account_id/.test(sql)) {
        return { rows: rows.map(value => ({
          id: value.id, account_id: value.accountId, purpose: value.purpose,
          key_id: value.keyId, ciphertext: value.ciphertext,
          attempts: value.attempts, lease_token: value.leaseToken
        })), rowCount: rows.length };
      }
      return { rows: [], rowCount };
    },
    release() { calls.push({ release: true }); }
  };
  const pool = {
    async query(sql, params = []) { calls.push({ sql, params }); return { rows: [], rowCount }; },
    async connect() { calls.push({ connect: true }); return client; }
  };
  return { pool, calls };
}

test('PostgreSQL outbox enqueue uses parameters and token-digest uniqueness', async () => {
  const f = poolFixture({ rowCount: 1 });
  const repository = createPostgresIdentityOutboxRepository({ pool: f.pool });
  const inserted = await repository.enqueueMessage({
    accountId: 'account-1', purpose: 'verification', tokenHash: 'a'.repeat(64),
    keyId: 'kms-key-v1', ciphertext: 'sealed-payload', createdAt: 100, availableAt: 100, attempts: 0
  });
  assert.equal(inserted, true);
  assert.match(f.calls[0].sql, /ON CONFLICT \(token_hash\) DO NOTHING/);
  assert.deepEqual(f.calls[0].params, [
    'account-1', 'verification', 'a'.repeat(64), 'kms-key-v1', 'sealed-payload', 100, 100
  ]);
});

test('PostgreSQL claim uses SKIP LOCKED and bounded transactional lease', async () => {
  const f = poolFixture({ rows: [row()] });
  const repository = createPostgresIdentityOutboxRepository({ pool: f.pool });
  const result = await repository.claimMessages({ now: 100, limit: 5, leaseUntil: 160 });
  assert.equal(result[0].accountId, 'account-1');
  const statements = f.calls.filter(call => typeof call.sql === 'string').map(call => call.sql);
  assert.equal(statements[0], 'BEGIN');
  assert.match(statements[1], /FOR UPDATE SKIP LOCKED/);
  assert.match(statements[1], /LIMIT \\$2/);
  assert.equal(statements[2], 'COMMIT');
  assert.ok(f.calls.some(call => call.release));
});

test('PostgreSQL outbox rejects invalid queue bounds and malformed values', async () => {
  const f = poolFixture();
  const repository = createPostgresIdentityOutboxRepository({ pool: f.pool });
  await assert.rejects(repository.enqueueMessage({
    accountId: 'account-1', purpose: 'verification', tokenHash: 'bad',
    keyId: 'key', ciphertext: 'cipher', createdAt: 1, availableAt: 1, attempts: 0
  }), /SHA-256/);
  await assert.rejects(repository.claimMessages({ now: 100, limit: 101, leaseUntil: 120 }), /Claim limit/);
  await assert.rejects(repository.claimMessages({ now: 100, limit: 1, leaseUntil: 2000 }), /15 minutes/);
  assert.equal(f.calls.length, 0);
});

test('PostgreSQL outbox delivery transitions are lease-token compare-and-set operations', async () => {
  const f = poolFixture({ rowCount: 1 });
  const repository = createPostgresIdentityOutboxRepository({ pool: f.pool });
  await repository.markDelivered({ id: 'outbox-1', leaseToken: 'lease-1', deliveredAt: 100 });
  await repository.rescheduleMessage({ id: 'outbox-1', leaseToken: 'lease-1', availableAt: 120, errorCode: 'TEMPORARY_FAILURE' });
  await repository.markDeadLetter({ id: 'outbox-1', leaseToken: 'lease-1', failedAt: 130, errorCode: 'DELIVERY_FAILED' });
  assert.equal(f.calls.length, 3);
  assert.ok(f.calls.every(call => /lease_token = \$2/.test(call.sql)));
  assert.equal(f.calls[0].params[1], 'lease-1');
});

test('PostgreSQL outbox refuses transitions after a lost lease', async () => {
  const f = poolFixture({ rowCount: 0 });
  const repository = createPostgresIdentityOutboxRepository({ pool: f.pool });
  await assert.rejects(repository.markDelivered({
    id: 'outbox-1', leaseToken: 'stale-lease', deliveredAt: 100
  }), error => error.code === 'OUTBOX_LEASE_LOST');
});
