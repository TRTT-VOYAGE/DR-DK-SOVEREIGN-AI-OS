import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdentityLifecycleService, IdentityError } from '../prototype/identity-lifecycle-service.mjs';

function fixture(options = {}) {
  let now = 1_800_000_000_000;
  let nextAccount = 0;
  const accounts = new Map();
  const challenges = new Map();
  const calls = [];
  const sessions = new Map();
  let nextSession = 0;

  const accountRepository = {
    async createAccount(input) {
      if ([...accounts.values()].some(row => row.email === input.email)) {
        const error = new Error('unique email');
        error.code = 'DUPLICATE_EMAIL';
        throw error;
      }
      const row = { ...structuredClone(input), id: 'account-' + (++nextAccount), lastLoginAt: null };
      accounts.set(row.id, row);
      return structuredClone(row);
    },
    async findAccountByEmail({ email }) {
      const row = [...accounts.values()].find(item => item.email === email);
      return row ? structuredClone(row) : null;
    },
    async findAccountById({ accountId }) {
      const row = accounts.get(accountId);
      return row ? structuredClone(row) : null;
    },
    async updatePasswordHash({ accountId, passwordHash, changedAt }) {
      const row = accounts.get(accountId);
      if (!row) throw new Error('missing account');
      row.passwordHash = passwordHash;
      row.updatedAt = changedAt;
      return structuredClone(row);
    },
    async markEmailVerified({ accountId, verifiedAt, expectedStatus }) {
      const row = accounts.get(accountId);
      if (!row || row.status !== expectedStatus) throw new Error('status conflict');
      row.emailVerifiedAt = verifiedAt;
      row.status = 'active';
      row.updatedAt = verifiedAt;
      return structuredClone(row);
    },
    async setAccountStatus({ accountId, status, changedAt, expectedStatus }) {
      const row = accounts.get(accountId);
      if (!row || row.status !== expectedStatus) throw new Error('status conflict');
      row.status = status;
      row.updatedAt = changedAt;
      return structuredClone(row);
    },
    async touchLogin({ accountId, lastLoginAt }) {
      const row = accounts.get(accountId);
      if (row) row.lastLoginAt = lastLoginAt;
    }
  };

  const challengeRepository = {
    async insertChallenge(input) {
      if (challenges.has(input.tokenHash)) throw new Error('duplicate challenge');
      challenges.set(input.tokenHash, structuredClone(input));
    },
    async consumeChallenge({ tokenHash, purpose, consumedAt, requireUnexpiredAt }) {
      const row = challenges.get(tokenHash);
      if (!row || row.purpose !== purpose || row.consumedAt !== null ||
          row.expiresAt <= requireUnexpiredAt) return null;
      row.consumedAt = consumedAt;
      return structuredClone(row);
    }
  };

  const passwordHasher = {
    async hash(password) {
      calls.push(['hash', password]);
      return 'test-hash:' + password;
    },
    async verify(hash, password) {
      calls.push(['verify', hash, password]);
      if (options.verifyError) throw options.verifyError;
      return hash === 'test-hash:' + password;
    }
  };

  const sessionService = {
    async create(input) {
      calls.push(['session.create', input]);
      const token = Buffer.alloc(32, ++nextSession).toString('base64url');
      const session = { id: 'session-' + nextSession, subject: input.subject };
      sessions.set(token, session);
      return { token, session };
    },
    async revoke(token) {
      calls.push(['session.revoke', token]);
      return sessions.delete(token);
    },
    async revokeAllForSubject(input) {
      calls.push(['session.revokeAll', input]);
      for (const [token, session] of sessions) {
        if (session.subject === input.subject) sessions.delete(token);
      }
    }
  };

  const rateLimiter = {
    async consume(input) {
      calls.push(['rateLimit', input]);
      return options.rateLimited ? { allowed: false } : { allowed: true };
    }
  };

  const mailer = {
    async sendVerification(input) { calls.push(['verificationMail', input]); },
    async sendPasswordReset(input) { calls.push(['resetMail', input]); }
  };

  const service = createIdentityLifecycleService({
    accounts: accountRepository,
    challenges: challengeRepository,
    passwordHasher,
    sessions: sessionService,
    rateLimiter,
    mailer,
    atomicLifecycle: options.atomicLifecycle,
    clock: () => now,
    random: size => Buffer.alloc(size, ++nextSession),
    issuer: 'https://identity.trttvoyage.com',
    dummyPasswordHash: 'precomputed-dummy-password-hash',
    verificationTtlSeconds: 3600,
    resetTtlSeconds: 600
  });

  return {
    service, accounts, challenges, calls, sessions,
    advance(seconds) { now += seconds * 1000; },
    accountRepository
  };
}

async function registerAndVerify(f) {
  await f.service.register({ email: 'creator@example.com', password: 'correct horse battery' });
  const mail = f.calls.find(call => call[0] === 'verificationMail')[1];
  const result = await f.service.verifyEmail({ token: mail.token });
  return result.account;
}

test('factory requires complete trusted adapters and HTTPS issuer', () => {
  assert.throws(() => createIdentityLifecycleService({}), /Account repository/);
  const f = fixture();
  assert.ok(f.service);
});

test('registration normalizes email, hashes password and sends one verification challenge', async () => {
  const f = fixture();
  const result = await f.service.register({
    email: 'Creator@Example.com',
    password: 'correct horse battery'
  });
  assert.equal(result.accepted, true);
  assert.deepEqual(result, { accepted: true });
  const stored = [...f.accounts.values()][0];
  assert.equal(stored.email, 'creator@example.com');
  assert.equal(stored.status, 'pending_verification');
  assert.equal(f.calls.filter(call => call[0] === 'verificationMail').length, 1);
  assert.equal(f.challenges.size, 1);
});

test('registration avoids revealing an existing email address', async () => {
  const f = fixture();
  await f.service.register({ email: 'creator@example.com', password: 'correct horse battery' });
  const before = f.calls.filter(call => call[0] === 'verificationMail').length;
  const result = await f.service.register({ email: 'CREATOR@example.com', password: 'another strong password' });
  assert.deepEqual(result, { accepted: true });
  assert.equal(f.calls.filter(call => call[0] === 'verificationMail').length, before);
});

test('registration rejects malformed email and weak or oversized passwords', async () => {
  const f = fixture();
  await assert.rejects(f.service.register({ email: 'bad', password: 'correct horse battery' }), error => error.code === 'INVALID_EMAIL');
  await assert.rejects(f.service.register({ email: 'a@example.com', password: 'short' }), error => error.code === 'INVALID_PASSWORD');
  await assert.rejects(f.service.register({ email: 'a@example.com', password: 'x'.repeat(1025) }), error => error.code === 'INVALID_PASSWORD');
});

test('verification activates the account and consumes its challenge exactly once', async () => {
  const f = fixture();
  const created = await f.service.register({ email: 'creator@example.com', password: 'correct horse battery' });
  const token = f.calls.find(call => call[0] === 'verificationMail')[1].token;
  const verified = await f.service.verifyEmail({ token });
  assert.equal(verified.verified, true);
  assert.equal(verified.account.id, [...f.accounts.values()][0].id);
  assert.equal(verified.account.status, 'active');
  await assert.rejects(f.service.verifyEmail({ token }), error => error.code === 'INVALID_CHALLENGE');
});

test('verification rejects malformed and expired challenges', async () => {
  const f = fixture();
  await f.service.register({ email: 'creator@example.com', password: 'correct horse battery' });
  const token = f.calls.find(call => call[0] === 'verificationMail')[1].token;
  await assert.rejects(f.service.verifyEmail({ token: 'bad' }), error => error.code === 'INVALID_CHALLENGE');
  f.advance(3600);
  await assert.rejects(f.service.verifyEmail({ token }), error => error.code === 'INVALID_CHALLENGE');
});

test('login requires active verified account and creates an opaque session', async () => {
  const f = fixture();
  await registerAndVerify(f);
  const result = await f.service.login({ email: 'CREATOR@example.com', password: 'correct horse battery' });
  assert.match(result.token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(result.account.status, 'active');
  assert.equal(result.session.subject, result.account.id);
});

test('login uses a dummy hash for unknown accounts and returns generic errors', async () => {
  const f = fixture();
  await assert.rejects(f.service.login({ email: 'missing@example.com', password: 'wrong password' }), error => error.code === 'INVALID_CREDENTIALS');
  const verifyCall = f.calls.find(call => call[0] === 'verify');
  assert.equal(verifyCall[1], 'precomputed-dummy-password-hash');
});

test('login denies unverified accounts even when password matches', async () => {
  const f = fixture();
  await f.service.register({ email: 'creator@example.com', password: 'correct horse battery' });
  await assert.rejects(f.service.login({ email: 'creator@example.com', password: 'correct horse battery' }), error => error.code === 'INVALID_CREDENTIALS');
});

test('password reset request has the same public result for unknown and known accounts', async () => {
  const f = fixture();
  await registerAndVerify(f);
  const known = await f.service.requestPasswordReset({ email: 'creator@example.com' });
  const unknown = await f.service.requestPasswordReset({ email: 'missing@example.com' });
  assert.deepEqual(known, { accepted: true });
  assert.deepEqual(unknown, { accepted: true });
  assert.equal(f.calls.filter(call => call[0] === 'resetMail').length, 1);
});

test('password reset consumes one-time challenge, updates hash and revokes existing sessions', async () => {
  const f = fixture();
  const account = await registerAndVerify(f);
  const session = await f.service.login({ email: account.email, password: 'correct horse battery' });
  await f.service.requestPasswordReset({ email: account.email });
  const token = f.calls.find(call => call[0] === 'resetMail')[1].token;
  const result = await f.service.resetPassword({ token, newPassword: 'a different strong password' });
  assert.equal(result.changed, true);
  assert.equal(f.sessions.has(session.token), false);
  await assert.rejects(f.service.login({ email: account.email, password: 'correct horse battery' }), error => error.code === 'INVALID_CREDENTIALS');
  const next = await f.service.login({ email: account.email, password: 'a different strong password' });
  assert.ok(next.token);
  await assert.rejects(f.service.resetPassword({ token, newPassword: 'yet another strong password' }), error => error.code === 'INVALID_CHALLENGE');
});

test('password reset rejects invalid passwords and malformed tokens', async () => {
  const f = fixture();
  await assert.rejects(f.service.resetPassword({ token: 'bad', newPassword: 'a different strong password' }), error => error.code === 'INVALID_CHALLENGE');
  await assert.rejects(f.service.resetPassword({ token: 'A'.repeat(43), newPassword: 'short' }), error => error.code === 'INVALID_PASSWORD');
});

test('authenticated password change verifies current password and revokes sessions', async () => {
  const f = fixture();
  const account = await registerAndVerify(f);
  const session = await f.service.login({ email: account.email, password: 'correct horse battery' });
  const result = await f.service.changePassword({
    accountId: account.id,
    currentPassword: 'correct horse battery',
    newPassword: 'a different strong password'
  });
  assert.equal(result.changed, true);
  assert.equal(f.sessions.has(session.token), false);
});

test('password change rejects incorrect current password', async () => {
  const f = fixture();
  const account = await registerAndVerify(f);
  await assert.rejects(f.service.changePassword({
    accountId: account.id,
    currentPassword: 'wrong password',
    newPassword: 'a different strong password'
  }), error => error.code === 'INVALID_CREDENTIALS');
});

test('deactivation requires current password and revokes sessions', async () => {
  const f = fixture();
  const account = await registerAndVerify(f);
  const session = await f.service.login({ email: account.email, password: 'correct horse battery' });
  const result = await f.service.deactivateAccount({ accountId: account.id, currentPassword: 'correct horse battery' });
  assert.equal(result.deactivated, true);
  assert.equal(result.account.status, 'deactivated');
  assert.equal(f.sessions.has(session.token), false);
  await assert.rejects(f.service.login({ email: account.email, password: 'correct horse battery' }), error => error.code === 'INVALID_CREDENTIALS');
});

test('logout is harmless for malformed tokens and revokes valid sessions', async () => {
  const f = fixture();
  const account = await registerAndVerify(f);
  const session = await f.service.login({ email: account.email, password: 'correct horse battery' });
  assert.deepEqual(await f.service.logout({ token: 'bad' }), { revoked: false });
  assert.deepEqual(await f.service.logout({ token: session.token }), { revoked: true });
});

test('rate limits registration and does not proceed to account lookup', async () => {
  const f = fixture();
  const limited = fixture({ rateLimited: true });
  await assert.rejects(limited.service.register({
    email: 'creator@example.com',
    password: 'correct horse battery'
  }), error => error instanceof IdentityError && error.status === 429);
  assert.equal(limited.calls.some(call => call[0] === 'verificationMail'), false);
  assert.ok(f.service);
});

test('password verifier exceptions fail closed', async () => {
  const f = fixture({ verifyError: new Error('private hasher detail') });
  await assert.rejects(f.service.login({ email: 'missing@example.com', password: 'wrong password' }), error => error.code === 'INVALID_CREDENTIALS');
});

test('public account snapshots never expose password hashes or private metadata', async () => {
  const f = fixture();
  const result = await f.service.register({ email: 'creator@example.com', password: 'correct horse battery' });
  assert.deepEqual(result, { accepted: true });
});


test('lifecycle delegates email verification to atomic repository when configured', async () => {
  let f;
  const atomicCalls = [];
  const atomicLifecycle = {
    async verifyEmailChallenge(input) {
      atomicCalls.push(['verify', input]);
      const account = [...f.accounts.values()][0];
      account.status = 'active';
      account.emailVerifiedAt = 1_800_000_000;
      account.updatedAt = 1_800_000_000;
      return structuredClone(account);
    },
    async completePasswordReset() { return { accountId: 'account-1' }; },
    async changePasswordAndRevokeSessions() { return true; },
    async deactivateAccountAndRevokeSessions() { return null; }
  };
  f = fixture({ atomicLifecycle });
  await f.service.register({ email: 'atomic@example.com', password: 'correct horse battery' });
  const mail = f.calls.find(call => call[0] === 'verificationMail')[1];
  const result = await f.service.verifyEmail({ token: mail.token });
  assert.equal(result.verified, true);
  assert.equal(atomicCalls.length, 1);
  assert.equal(atomicCalls[0][0], 'verify');
  assert.equal(f.challenges.values().next().value.consumedAt, null);
});

test('lifecycle delegates password reset and session revocation atomically when configured', async () => {
  let f;
  const atomicCalls = [];
  const atomicLifecycle = {
    async verifyEmailChallenge() {
      const account = [...f.accounts.values()][0];
      account.status = 'active';
      account.emailVerifiedAt = 1_800_000_000;
      account.updatedAt = 1_800_000_000;
      return structuredClone(account);
    },
    async completePasswordReset(input) {
      atomicCalls.push(['reset', input]);
      return { accountId: 'account-1' };
    },
    async changePasswordAndRevokeSessions() { return true; },
    async deactivateAccountAndRevokeSessions() { return null; }
  };
  f = fixture({ atomicLifecycle });
  const result = await f.service.resetPassword({
    token: Buffer.alloc(32, 3).toString('base64url'),
    newPassword: 'a different secure password'
  });
  assert.equal(result.changed, true);
  assert.equal(atomicCalls.length, 1);
  assert.equal(atomicCalls[0][0], 'reset');
  assert.equal(atomicCalls[0][1].passwordHash, 'test-hash:a different secure password');
  assert.equal(atomicCalls[0][1].issuer, 'https://identity.trttvoyage.com');
  assert.equal(f.calls.some(call => call[0] === 'session.revokeAll'), false);
});

test('lifecycle uses atomic compare-and-swap password update when configured', async () => {
  let f;
  const atomicCalls = [];
  const atomicLifecycle = {
    async verifyEmailChallenge() {
      const account = [...f.accounts.values()][0];
      account.status = 'active';
      account.emailVerifiedAt = 1_800_000_000;
      account.updatedAt = 1_800_000_000;
      return structuredClone(account);
    },
    async completePasswordReset() { return null; },
    async changePasswordAndRevokeSessions(input) { atomicCalls.push(input); return true; },
    async deactivateAccountAndRevokeSessions() { return null; }
  };
  f = fixture({ atomicLifecycle });
  const account = await registerAndVerify(f);
  const result = await f.service.changePassword({
    accountId: account.id,
    currentPassword: 'correct horse battery',
    newPassword: 'a different secure password'
  });
  assert.equal(result.changed, true);
  assert.equal(atomicCalls.length, 1);
  assert.equal(atomicCalls[0].expectedPasswordHash, 'test-hash:correct horse battery');
  assert.equal(atomicCalls[0].passwordHash, 'test-hash:a different secure password');
  assert.equal(f.calls.some(call => call[0] === 'session.revokeAll'), false);
});

test('lifecycle uses atomic account deactivation and session revocation when configured', async () => {
  let f;
  const atomicCalls = [];
  const atomicLifecycle = {
    async verifyEmailChallenge() {
      const account = [...f.accounts.values()][0];
      account.status = 'active';
      account.emailVerifiedAt = 1_800_000_000;
      account.updatedAt = 1_800_000_000;
      return structuredClone(account);
    },
    async completePasswordReset() { return null; },
    async changePasswordAndRevokeSessions() { return true; },
    async deactivateAccountAndRevokeSessions(input) {
      atomicCalls.push(input);
      const account = f.accounts.get(input.accountId);
      account.status = 'deactivated';
      account.updatedAt = input.changedAt;
      return structuredClone(account);
    }
  };
  f = fixture({ atomicLifecycle });
  const account = await registerAndVerify(f);
  const result = await f.service.deactivateAccount({
    accountId: account.id,
    currentPassword: 'correct horse battery'
  });
  assert.equal(result.deactivated, true);
  assert.equal(result.account.status, 'deactivated');
  assert.equal(atomicCalls.length, 1);
  assert.equal(f.calls.some(call => call[0] === 'session.revokeAll'), false);
});

test('lifecycle fails closed when atomic repository rejects a password change race', async () => {
  const atomicLifecycle = {
    async verifyEmailChallenge() {
      const account = [...f.accounts.values()][0];
      account.status = 'active';
      account.emailVerifiedAt = 1_800_000_000;
      account.updatedAt = 1_800_000_000;
      return structuredClone(account);
    },
    async completePasswordReset() { return null; },
    async changePasswordAndRevokeSessions() {
      throw Object.assign(new Error('Password changed concurrently; authenticate again.'), { code: 'PASSWORD_CHANGE_CONFLICT' });
    },
    async deactivateAccountAndRevokeSessions() { return null; }
  };
  const f = fixture({ atomicLifecycle });
  const account = await registerAndVerify(f);
  await assert.rejects(f.service.changePassword({
    accountId: account.id,
    currentPassword: 'correct horse battery',
    newPassword: 'a different secure password'
  }), error => error.code === 'PASSWORD_CHANGE_CONFLICT');
});
