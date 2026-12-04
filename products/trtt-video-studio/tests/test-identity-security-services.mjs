import test from 'node:test';
import assert from 'node:assert/strict';
import { IDENTITY_RATE_LIMIT_POLICIES, createIdentityRateLimiter, createMemoryIdentityRateLimitRepository } from '../prototype/identity-rate-limit.mjs';
import { createIdentityAuditLog, createMemoryIdentityAuditRepository } from '../prototype/identity-audit-log.mjs';
import { createIdentityPrincipalResolver, createIdentityRequestContext, createAuthenticatedHandler } from '../prototype/identity-principal.mjs';
import { createIdentityCredentialPolicy } from '../prototype/identity-credential-policy.mjs';
import { createIdentitySecurityEvents } from '../prototype/identity-security-events.mjs';

const KEY = Buffer.alloc(32, 7);
const ISSUER = 'https://identity.trttvoyage.test';
const PRINCIPAL = Object.freeze({
  authenticated: true, issuer: ISSUER, subject: 'account-1',
  accountId: 'account-1', emailVerified: true, sessionId: 'session-1',
  sessionExpiresAt: 1_900_000_000
});
const TOKEN = Buffer.alloc(32, 9).toString('base64url');

function rateFixture({ now = 1_800_000_000_000, policies } = {}) {
  let time = now;
  const repository = createMemoryIdentityRateLimitRepository();
  const limiter = createIdentityRateLimiter({
    repository, fingerprintKey: KEY, clock: () => time, policies
  });
  return { repository, limiter, setTime(value) { time = value; } };
}

function auditFixture() {
  const repository = createMemoryIdentityAuditRepository();
  const audit = createIdentityAuditLog({
    repository, fingerprintKey: KEY, clock: () => 1_800_000_000_000
  });
  return { repository, audit };
}

function validAudit(overrides = {}) {
  return {
    eventType: 'login_succeeded',
    outcome: 'success',
    issuer: ISSUER,
    subject: 'account-1',
    accountId: 'account-1',
    requestId: 'request-1',
    ip: '192.0.2.10',
    userAgent: 'TRTT-Test/1.0',
    metadata: { authMethod: 'PASSWORD' },
    ...overrides
  };
}

test('rate limiter requires a repository, independent HMAC key and clock', () => {
  assert.throws(() => createIdentityRateLimiter(), /repository/);
  assert.throws(() => createIdentityRateLimiter({
    repository: createMemoryIdentityRateLimitRepository(), fingerprintKey: Buffer.alloc(16)
  }), /256 bits/);
  assert.throws(() => createIdentityRateLimiter({
    repository: createMemoryIdentityRateLimitRepository(), fingerprintKey: KEY, clock: 1
  }), /clock/);
});

test('rate limiter requires every declared action policy and validates policy bounds', () => {
  const repository = createMemoryIdentityRateLimitRepository();
  assert.throws(() => createIdentityRateLimiter({
    repository, fingerprintKey: KEY, policies: {}
  }), /Missing rate-limit action policy/);
  const policies = structuredClone(IDENTITY_RATE_LIMIT_POLICIES);
  policies.login.account.limit = 0;
  assert.throws(() => createIdentityRateLimiter({ repository, fingerprintKey: KEY, policies }), /Invalid rate-limit policy/);
});

test('rate limiter rejects unknown actions and malformed request ids', async () => {
  const { limiter } = rateFixture();
  await assert.rejects(limiter.consume({ action: 'admin_override' }), /Unsupported/);
  await assert.rejects(limiter.consume({ action: 'login', requestId: 'bad request id' }), /request id/);
});

test('rate limiter fingerprints identifiers without exposing raw values to repository', async () => {
  const calls = [];
  const repository = {
    async consumeBucket(input) {
      calls.push(input);
      return { allowed: true, remaining: 3, retryAfterSeconds: 0 };
    }
  };
  const limiter = createIdentityRateLimiter({ repository, fingerprintKey: KEY });
  await limiter.consume({
    action: 'login', ip: '203.0.113.8',
    accountId: 'creator-private-id', email: 'Creator@Example.test',
    deviceId: 'android-device-private'
  });
  assert.equal(calls.length, 3);
  for (const call of calls) {
    assert.match(call.bucketHash, /^[a-f0-9]{64}$/);
    assert.equal(JSON.stringify(call).includes('203.0.113.8'), false);
    assert.equal(JSON.stringify(call).includes('creator-private-id'), false);
    assert.equal(JSON.stringify(call).includes('Creator@Example.test'), false);
    assert.equal(JSON.stringify(call).includes('android-device-private'), false);
  }
});

test('rate limiter normalizes email fingerprints but separates actions and dimensions', async () => {
  const hashes = [];
  const repository = { async consumeBucket(input) {
    hashes.push(input.bucketHash);
    return { allowed: true, remaining: 1, retryAfterSeconds: 0 };
  } };
  const limiter = createIdentityRateLimiter({ repository, fingerprintKey: KEY });
  await limiter.consume({ action: 'login', key: 'Creator@Example.test' });
  await limiter.consume({ action: 'login', key: 'creator@example.test' });
  await limiter.consume({ action: 'password_reset_request', key: 'creator@example.test' });
  assert.equal(hashes[0], hashes[1]);
  assert.notEqual(hashes[1], hashes[2]);
});

test('rate limiter reports allowed decisions and skips omitted dimensions', async () => {
  const { limiter } = rateFixture();
  const result = await limiter.consume({ action: 'login', accountId: 'account-1' });
  assert.equal(result.allowed, true);
  assert.equal(result.action, 'login');
  assert.equal(result.dimensions.length, 1);
  assert.equal(result.dimensions[0].dimension, 'account');
});

test('rate limiter blocks after configured account threshold', async () => {
  const { limiter } = rateFixture();
  for (let i = 0; i < 8; i += 1) {
    const decision = await limiter.consume({ action: 'login', accountId: 'account-1' });
    assert.equal(decision.allowed, true);
  }
  const blocked = await limiter.consume({ action: 'login', accountId: 'account-1' });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds, 1800);
  assert.equal(blocked.dimensions[0].remaining, 0);
});

test('rate limiter applies multiple dimensions and reports maximum retry delay', async () => {
  const { limiter } = rateFixture();
  for (let i = 0; i < 8; i += 1) {
    await limiter.consume({ action: 'login', ip: '192.0.2.1', accountId: 'account-a' });
  }
  const blocked = await limiter.consume({ action: 'login', ip: '192.0.2.1', accountId: 'account-a' });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.dimensions.length, 2);
  assert.equal(blocked.retryAfterSeconds, 1800);
});

test('rate limiter resets an expired window and allows a new attempt', async () => {
  const { limiter, setTime } = rateFixture();
  for (let i = 0; i < 8; i += 1) await limiter.consume({ action: 'login', accountId: 'account-1' });
  const blocked = await limiter.consume({ action: 'login', accountId: 'account-1' });
  assert.equal(blocked.allowed, false);
  setTime(1_800_000_000_000 + 901_000);
  const allowed = await limiter.consume({ action: 'login', accountId: 'account-1' });
  assert.equal(allowed.allowed, true);
});

test('rate limiter rejects invalid repository decisions instead of failing open', async () => {
  const limiter = createIdentityRateLimiter({
    repository: { async consumeBucket() { return { allowed: 'yes' }; } },
    fingerprintKey: KEY
  });
  await assert.rejects(limiter.consume({ action: 'login', accountId: 'account-1' }), /invalid decision/);
});

test('rate limiter enforce throws a bounded 429 error when denied', async () => {
  const limiter = createIdentityRateLimiter({
    repository: { async consumeBucket() { return { allowed: false, remaining: 0, retryAfterSeconds: 45 }; } },
    fingerprintKey: KEY
  });
  await assert.rejects(limiter.enforce({ action: 'login', accountId: 'account-1' }), error =>
    error.name === 'IdentityRateLimitError' && error.code === 'RATE_LIMITED' &&
    error.status === 429 && error.retryAfterSeconds === 45);
});

test('memory rate-limit repository rejects malformed bucket digests and counters', async () => {
  const repository = createMemoryIdentityRateLimitRepository();
  await assert.rejects(repository.consumeBucket({
    bucketHash: 'bad', limit: 1, windowSeconds: 60, cooldownSeconds: 60, now: 1
  }), /SHA-256/);
  await assert.rejects(repository.consumeBucket({
    bucketHash: 'a'.repeat(64), limit: 0, windowSeconds: 60, cooldownSeconds: 60, now: 1
  }), /permitted bounds/);
});

test('audit log requires a repository and independent pseudonymization key', () => {
  assert.throws(() => createIdentityAuditLog(), /repository/);
  assert.throws(() => createIdentityAuditLog({
    repository: createMemoryIdentityAuditRepository(), fingerprintKey: Buffer.alloc(8)
  }), /256-bit/);
});

test('audit log stores only pseudonymous actor, account, IP and user-agent fingerprints', async () => {
  const { repository, audit } = auditFixture();
  const result = await audit.record(validAudit());
  assert.equal(result.sequence, 1);
  const stream = await repository.listEvents({ streamFingerprint: result.streamFingerprint, limit: 1 });
  assert.equal(typeof result.eventHash, 'string');
  assert.equal(result.eventHash.length, 64);
  assert.equal(JSON.stringify(stream).includes('192.0.2.10'), false);
  assert.equal(JSON.stringify(stream).includes('TRTT-Test/1.0'), false);
});

test('audit event records use stable per-account sequence and hash chain', async () => {
  const { repository, audit } = auditFixture();
  const first = await audit.record(validAudit());
  const second = await audit.record(validAudit({ eventType: 'password_changed', metadata: { authMethod: 'PASSWORD' } }));
  assert.equal(first.sequence, 1);
  assert.equal(second.sequence, 2);
  assert.equal(second.previousHash, first.eventHash);
});

test('audit event streams are separated by pseudonymous account identity', async () => {
  const { audit } = auditFixture();
  const first = await audit.record(validAudit());
  const second = await audit.record(validAudit({ subject: 'account-2', accountId: 'account-2' }));
  assert.equal(first.sequence, 1);
  assert.equal(second.sequence, 1);
  assert.notEqual(first.eventHash, second.eventHash);
});

test('audit rejects unsupported event names and outcomes', async () => {
  const { audit } = auditFixture();
  await assert.rejects(audit.record(validAudit({ eventType: 'password_value_logged' })), /Unsupported/);
  await assert.rejects(audit.record(validAudit({ outcome: 'maybe' })), /outcome/);
});

test('audit rejects unallowlisted metadata and unsafe metadata values', async () => {
  const { audit } = auditFixture();
  await assert.rejects(audit.record(validAudit({ metadata: { email: 'private@example.test' } })), /not allowlisted/);
  await assert.rejects(audit.record(validAudit({ metadata: { reasonCode: 'contains spaces' } })), /uppercase/);
  await assert.rejects(audit.record(validAudit({ metadata: { sessionCount: -1 } })), /non-negative/);
});

test('audit rejects oversized and malformed identity context', async () => {
  const { audit } = auditFixture();
  await assert.rejects(audit.record(validAudit({ issuer: '' })), /Issuer/);
  await assert.rejects(audit.record(validAudit({ subject: 'x'.repeat(513) })), /Subject/);
  await assert.rejects(audit.record(validAudit({ requestId: 'bad id' })), /Request id/);
  await assert.rejects(audit.record(validAudit({ ip: 'x'.repeat(129) })), /IP address/);
  await assert.rejects(audit.record(validAudit({ userAgent: 'x'.repeat(1025) })), /User agent/);
});

test('audit event IDs and pseudonymous fingerprints do not repeat raw values', async () => {
  const { audit } = auditFixture();
  const result = await audit.record(validAudit());
  assert.notEqual(result.id, 'account-1');
  assert.equal(JSON.stringify(result).includes('account-1'), false);
  assert.equal(JSON.stringify(result).includes('Creator@Example.test'), false);
});

test('audit memory adapter verifies an untampered chain', async () => {
  const { repository, audit } = auditFixture();
  const first = await audit.record(validAudit());
  const second = await audit.record(validAudit({ eventType: 'session_created' }));
  const events = await repository.listEvents({ streamFingerprint: second.streamFingerprint, limit: 10 });
  assert.equal(first.sequence, 1);
  assert.equal(second.sequence, 2);
  assert.equal(typeof repository.verifyStream, 'function');
  assert.equal(events.length, 2);
  assert.equal(await repository.verifyStream(second.streamFingerprint), true);
});

test('audit repository rejects invalid stream fingerprints and page bounds', async () => {
  const repository = createMemoryIdentityAuditRepository();
  await assert.rejects(repository.listEvents({ streamFingerprint: 'bad' }), /fingerprint/);
  await assert.rejects(repository.listEvents({ streamFingerprint: 'a'.repeat(64), limit: 501 }), /bounds/);
});

test('principal resolver rejects missing dependencies and non-HTTPS issuer', () => {
  assert.throws(() => createIdentityPrincipalResolver(), /authentication function/);
  assert.throws(() => createIdentityPrincipalResolver({
    authenticate() {}, accounts: { findAccountById() {} }, identityIssuer: 'http://identity.test'
  }), /HTTPS/);
});

test('principal resolver binds identity to exact issuer and account state', async () => {
  const accounts = { async findAccountById({ accountId }) {
    assert.equal(accountId, 'account-1');
    return { id: 'account-1', status: 'active', emailVerifiedAt: 1 };
  } };
  const resolver = createIdentityPrincipalResolver({
    authenticate: async token => ({ verified: token === TOKEN, issuer: ISSUER, subject: 'account-1', session: { id: 'session-1', expiresAt: 1_900_000_000 } }),
    accounts, identityIssuer: ISSUER
  });
  const result = await resolver.resolve({ headers: { authorization: 'Bearer ' + TOKEN } });
  assert.equal(result.authenticated, true);
  assert.equal(result.accountId, 'account-1');
  assert.equal(result.emailVerified, true);
  assert.equal(result.sessionId, 'session-1');
});

test('principal resolver rejects malformed bearer token without calling authenticator', async () => {
  let calls = 0;
  const resolver = createIdentityPrincipalResolver({
    authenticate: async () => { calls += 1; return null; },
    accounts: { async findAccountById() { return null; } },
    identityIssuer: ISSUER
  });
  await assert.rejects(resolver.resolve({ headers: { authorization: 'Bearer short' } }), error => error.code === 'UNAUTHENTICATED');
  assert.equal(calls, 0);
});

test('principal resolver rejects unverified, wrong-issuer and missing accounts', async () => {
  const cases = [
    { verified: false, issuer: ISSUER, subject: 'account-1' },
    { verified: true, issuer: 'https://attacker.test', subject: 'account-1' },
    { verified: true, issuer: ISSUER, subject: 'account-1' }
  ];
  for (let index = 0; index < cases.length; index += 1) {
    const resolver = createIdentityPrincipalResolver({
      authenticate: async () => cases[index],
      accounts: { async findAccountById() {
        return index === 2 ? { id: 'account-1', status: 'suspended', emailVerifiedAt: 1 } : null;
      } },
      identityIssuer: ISSUER
    });
    await assert.rejects(resolver.resolve({ headers: { authorization: 'Bearer ' + TOKEN } }), error => error.code === 'UNAUTHENTICATED');
  }
});

test('principal resolver requires email verification by default', async () => {
  const resolver = createIdentityPrincipalResolver({
    authenticate: async () => ({ verified: true, issuer: ISSUER, subject: 'account-1' }),
    accounts: { async findAccountById() { return { id: 'account-1', status: 'active', emailVerifiedAt: null }; } },
    identityIssuer: ISSUER
  });
  await assert.rejects(resolver.resolve({ headers: { authorization: 'Bearer ' + TOKEN } }), /active identity session/);
});

test('principal resolver can be configured for pre-verification onboarding endpoints', async () => {
  const resolver = createIdentityPrincipalResolver({
    authenticate: async () => ({ verified: true, issuer: ISSUER, subject: 'account-1' }),
    accounts: { async findAccountById() { return { id: 'account-1', status: 'active', emailVerifiedAt: null }; } },
    identityIssuer: ISSUER, requireVerifiedEmail: false
  });
  const result = await resolver.resolve({ headers: { authorization: 'Bearer ' + TOKEN } });
  assert.equal(result.emailVerified, false);
});

test('request context rejects forged principal and invalid request id', () => {
  assert.throws(() => createIdentityRequestContext({ principal: { authenticated: false } }), /verified identity/);
  assert.throws(() => createIdentityRequestContext({ principal: PRINCIPAL, requestId: 'bad request' }), /Request id/);
});

test('request context freezes principal snapshot and uses a generated correlation ID', () => {
  const context = createIdentityRequestContext({ principal: PRINCIPAL });
  assert.equal(typeof context.requestId, 'string');
  assert.equal(context.principal.accountId, 'account-1');
  assert.equal(Object.isFrozen(context), true);
  assert.equal(Object.isFrozen(context.principal), true);
});

test('authenticated handler resolves principal before calling business handler', async () => {
  const sequence = [];
  const handler = createAuthenticatedHandler({
    resolver: { async resolve() { sequence.push('auth'); return PRINCIPAL; } },
    handler: async (_request, context) => { sequence.push('handler'); return context.principal.subject; }
  });
  const result = await handler({ headers: {}, requestId: 'req-1' });
  assert.equal(result, 'account-1');
  assert.deepEqual(sequence, ['auth', 'handler']);
});

test('authenticated handler never invokes handler after authentication failure', async () => {
  let calls = 0;
  const handler = createAuthenticatedHandler({
    resolver: { async resolve() { throw Object.assign(new Error('no'), { code: 'UNAUTHENTICATED' }); } },
    handler: async () => { calls += 1; }
  });
  await assert.rejects(handler({ headers: {} }), /no/);
  assert.equal(calls, 0);
});

test('credential policy requires local compromised-password checker by default', () => {
  assert.throws(() => createIdentityCredentialPolicy(), /local compromised-password checker/);
  assert.throws(() => createIdentityCredentialPolicy({
    compromisedPasswordChecker: { isCompromised() {} }, minLength: 3
  }), /length policy/);
});

test('credential policy rejects missing, short, oversized and NUL-containing passwords', async () => {
  const policy = createIdentityCredentialPolicy({
    compromisedPasswordChecker: { async isCompromised() { return false; } }
  });
  assert.deepEqual((await policy.evaluate(undefined)).issues, ['PASSWORD_REQUIRED']);
  assert.deepEqual((await policy.evaluate('short')).issues, ['PASSWORD_TOO_SHORT']);
  assert.deepEqual((await policy.evaluate('x'.repeat(1025))).issues, ['PASSWORD_TOO_LONG']);
  assert.deepEqual((await policy.evaluate('safe\0unsafe-password')).issues, ['PASSWORD_INVALID_CHARACTER']);
});

test('credential policy accepts a long unique passphrase without forced character classes', async () => {
  const policy = createIdentityCredentialPolicy({
    compromisedPasswordChecker: { async isCompromised() { return false; } }
  });
  const result = await policy.evaluate('amar shonar bangla ami tomay bhalobashi 2026');
  assert.equal(result.accepted, true);
  assert.deepEqual(result.issues, []);
});

test('credential policy rejects compromised passwords without echoing the secret', async () => {
  const secret = 'this password appears in a local compromised corpus';
  const policy = createIdentityCredentialPolicy({
    compromisedPasswordChecker: { async isCompromised(value) { assert.equal(value, secret); return true; } }
  });
  const result = await policy.evaluate(secret);
  assert.equal(result.accepted, false);
  assert.deepEqual(result.issues, ['PASSWORD_COMPROMISED']);
  assert.equal(JSON.stringify(result).includes(secret), false);
});

test('credential policy fails closed when the required local checker errors', async () => {
  const policy = createIdentityCredentialPolicy({
    compromisedPasswordChecker: { async isCompromised() { throw new Error('private corpus error'); } }
  });
  const result = await policy.evaluate('a sufficiently long unique passphrase');
  assert.equal(result.accepted, false);
  assert.deepEqual(result.issues, ['COMPROMISED_CHECK_UNAVAILABLE']);
});

test('credential policy can explicitly allow an unavailable optional checker', async () => {
  const policy = createIdentityCredentialPolicy({
    requireCompromisedCheck: false
  });
  const result = await policy.evaluate('a sufficiently long unique passphrase');
  assert.equal(result.accepted, true);
  assert.deepEqual(result.issues, []);
});

test('credential policy assertion throws a stable non-secret error code', async () => {
  const policy = createIdentityCredentialPolicy({
    compromisedPasswordChecker: { async isCompromised() { return true; } }
  });
  await assert.rejects(policy.assertAcceptable('a sufficiently long unique passphrase'), error =>
    error.name === 'IdentityCredentialPolicyError' && error.code === 'PASSWORD_COMPROMISED' &&
    !error.message.includes('passphrase'));
});

test('security events requires HTTPS issuer and connected adapters', () => {
  assert.throws(() => createIdentitySecurityEvents(), /rate limiter/);
  assert.throws(() => createIdentitySecurityEvents({
    rateLimiter: { consume() {} }, auditLog: { record() {} }, issuer: 'http://identity.test'
  }), /HTTPS/);
});

test('security event guard allows requests and does not create rate-limit audit noise', async () => {
  let audits = 0;
  const events = createIdentitySecurityEvents({
    rateLimiter: { async consume() { return { allowed: true, retryAfterSeconds: 0 }; } },
    auditLog: { async record() { audits += 1; } }, issuer: ISSUER
  });
  const result = await events.guardAttempt({ action: 'login', accountId: 'account-1' });
  assert.equal(result.allowed, true);
  assert.equal(audits, 0);
});

test('security event guard audits denied requests and returns retry-after metadata', async () => {
  const auditRows = [];
  const events = createIdentitySecurityEvents({
    rateLimiter: { async consume() { return { allowed: false, retryAfterSeconds: 60 }; } },
    auditLog: { async record(event) { auditRows.push(event); return { id: 'x' }; } },
    issuer: ISSUER
  });
  await assert.rejects(events.guardAttempt({
    action: 'login', ip: '192.0.2.2', requestId: 'req-1'
  }), error => error.code === 'RATE_LIMITED' && error.status === 429 && error.retryAfterSeconds === 60);
  assert.equal(auditRows.length, 1);
  assert.equal(auditRows[0].eventType, 'rate_limit_triggered');
  assert.equal(auditRows[0].subject, 'anonymous');
  assert.deepEqual(auditRows[0].metadata, { reasonCode: 'RATE_LIMITED', policyId: 'LOGIN' });
});

test('security event guard rejects unsupported action before calling rate limiter', async () => {
  let calls = 0;
  const events = createIdentitySecurityEvents({
    rateLimiter: { async consume() { calls += 1; return { allowed: true }; } },
    auditLog: { async record() {} }, issuer: ISSUER
  });
  await assert.rejects(events.guardAttempt({ action: 'root_access' }), /Unsupported/);
  assert.equal(calls, 0);
});

test('security event facade records login success and failure with safe event metadata', async () => {
  const rows = [];
  const events = createIdentitySecurityEvents({
    rateLimiter: { async consume() { return { allowed: true }; } },
    auditLog: { async record(event) { rows.push(event); return { id: 'event' }; } },
    issuer: ISSUER
  });
  await events.recordLogin({ success: true, accountId: 'account-1', requestId: 'req-1' });
  await events.recordLogin({ success: false, requestId: 'req-2', failureCode: 'INVALID_CREDENTIALS' });
  assert.equal(rows[0].eventType, 'login_succeeded');
  assert.equal(rows[1].eventType, 'login_failed');
  assert.equal(rows[1].subject, 'anonymous');
  assert.deepEqual(rows[1].metadata, { failureCode: 'INVALID_CREDENTIALS' });
});

test('security event facade records password changes and session revocations', async () => {
  const rows = [];
  const events = createIdentitySecurityEvents({
    rateLimiter: { async consume() { return { allowed: true }; } },
    auditLog: { async record(event) { rows.push(event); return { id: 'event' }; } },
    issuer: ISSUER
  });
  await events.recordPasswordChange({ accountId: 'account-1', requestId: 'req-3' });
  await events.recordSessionRevocation({ accountId: 'account-1', count: 4, all: true });
  assert.equal(rows[0].eventType, 'password_changed');
  assert.equal(rows[1].eventType, 'sessions_revoked_all');
  assert.equal(rows[1].metadata.sessionCount, 4);
});

test('security event facade rejects unsafe metadata counts and request IDs', async () => {
  const events = createIdentitySecurityEvents({
    rateLimiter: { async consume() { return { allowed: true }; } },
    auditLog: { async record() {} }, issuer: ISSUER
  });
  await assert.rejects(events.recordSessionRevocation({ accountId: 'account-1', count: -1 }), /count/);
  await assert.rejects(events.recordLogin({ success: true, requestId: 'bad id' }), /request id/);
});


test('rate limiter exposes the exact action names used by the identity lifecycle service', async () => {
  const calls = [];
  const limiter = createIdentityRateLimiter({
    repository: { async consumeBucket(input) {
      calls.push(input);
      return { allowed: true, remaining: 5, retryAfterSeconds: 0 };
    } },
    fingerprintKey: KEY
  });
  const actions = [
    'register', 'login', 'verify_email', 'password_reset_request',
    'password_reset_complete', 'password_change', 'account_deactivate'
  ];
  for (const action of actions) {
    const decision = await limiter.consume({ action, key: 'normalized-request-key' });
    assert.equal(decision.allowed, true, action);
    assert.equal(decision.dimensions[0].dimension, 'key', action);
  }
  assert.equal(calls.length, actions.length);
});

test('rate limiter keeps IP and opaque request-key buckets independent', async () => {
  const calls = [];
  const limiter = createIdentityRateLimiter({
    repository: { async consumeBucket(input) {
      calls.push(input);
      return { allowed: true, remaining: 2, retryAfterSeconds: 0 };
    } },
    fingerprintKey: KEY
  });
  const decision = await limiter.consume({
    action: 'login', key: 'account-or-email-key', ip: '203.0.113.22'
  });
  assert.equal(decision.dimensions.length, 2);
  assert.notEqual(calls[0].bucketHash, calls[1].bucketHash);
});

test('rate limiter produces different pseudonyms after dedicated key rotation', async () => {
  const hashes = [];
  const repository = { async consumeBucket(input) {
    hashes.push(input.bucketHash);
    return { allowed: true, remaining: 2, retryAfterSeconds: 0 };
  } };
  const first = createIdentityRateLimiter({ repository, fingerprintKey: KEY });
  const second = createIdentityRateLimiter({ repository, fingerprintKey: Buffer.alloc(32, 8) });
  await first.consume({ action: 'login', key: 'same-value' });
  await second.consume({ action: 'login', key: 'same-value' });
  assert.notEqual(hashes[0], hashes[1]);
});

test('audit log rejects timestamps outside safe integer range', async () => {
  const { audit } = auditFixture();
  await assert.rejects(audit.record(validAudit({ occurredAt: Number.MAX_SAFE_INTEGER + 1 })), /timestamp/);
});

test('audit hash chain is isolated when account pseudonymization key rotates', async () => {
  const repository = createMemoryIdentityAuditRepository();
  const first = createIdentityAuditLog({ repository, fingerprintKey: KEY, clock: () => 1_800_000_000_000 });
  const second = createIdentityAuditLog({ repository, fingerprintKey: Buffer.alloc(32, 8), clock: () => 1_800_000_000_000 });
  const a = await first.record(validAudit());
  const b = await second.record(validAudit());
  assert.equal(a.sequence, 1);
  assert.equal(b.sequence, 1);
  assert.notEqual(a.streamFingerprint, b.streamFingerprint);
});

test('principal resolver rejects duplicate authorization header arrays and query token shortcuts', async () => {
  let calls = 0;
  const resolver = createIdentityPrincipalResolver({
    authenticate: async () => { calls += 1; return null; },
    accounts: { async findAccountById() { return null; } },
    identityIssuer: ISSUER
  });
  await assert.rejects(resolver.resolve({ headers: { authorization: ['Bearer ' + TOKEN] }, url: '/?access_token=' + TOKEN }), /active identity session/);
  assert.equal(calls, 0);
});

test('principal resolver rejects mismatched account identity returned by repository', async () => {
  const resolver = createIdentityPrincipalResolver({
    authenticate: async () => ({ verified: true, issuer: ISSUER, subject: 'account-1' }),
    accounts: { async findAccountById() { return { id: 'account-2', status: 'active', emailVerifiedAt: 1 }; } },
    identityIssuer: ISSUER
  });
  await assert.rejects(resolver.resolve({ headers: { authorization: 'Bearer ' + TOKEN } }), /active identity session/);
});

test('principal resolver rejects malformed session metadata', async () => {
  const resolver = createIdentityPrincipalResolver({
    authenticate: async () => ({
      verified: true, issuer: ISSUER, subject: 'account-1',
      session: { id: 'session-1', expiresAt: 'later' }
    }),
    accounts: { async findAccountById() { return { id: 'account-1', status: 'active', emailVerifiedAt: 1 }; } },
    identityIssuer: ISSUER
  });
  await assert.rejects(resolver.resolve({ headers: { authorization: 'Bearer ' + TOKEN } }), /active identity session/);
});

test('credential policy rejects invalid timeout configuration', () => {
  assert.throws(() => createIdentityCredentialPolicy({
    compromisedPasswordChecker: { isCompromised() {} },
    compromisedCheckTimeoutMs: 1
  }), /timeout/);
});

test('credential policy enforces a real timeout even when checker ignores AbortSignal', async () => {
  const policy = createIdentityCredentialPolicy({
    compromisedPasswordChecker: { isCompromised() { return new Promise(() => {}); } },
    compromisedCheckTimeoutMs: 100
  });
  const result = await policy.evaluate('a sufficiently long unique passphrase');
  assert.equal(result.accepted, false);
  assert.deepEqual(result.issues, ['COMPROMISED_CHECK_TIMEOUT']);
});

test('credential policy passes AbortSignal to the local checker', async () => {
  let receivedSignal;
  const policy = createIdentityCredentialPolicy({
    compromisedPasswordChecker: { async isCompromised(_password, options) {
      receivedSignal = options.signal;
      return false;
    } }
  });
  await policy.evaluate('a sufficiently long unique passphrase');
  assert.equal(receivedSignal instanceof AbortSignal, true);
  assert.equal(receivedSignal.aborted, false);
});

test('security event guard supports every identity lifecycle rate-limit action', async () => {
  const seen = [];
  const events = createIdentitySecurityEvents({
    rateLimiter: { async consume(input) { seen.push(input.action); return { allowed: true, retryAfterSeconds: 0 }; } },
    auditLog: { async record() {} }, issuer: ISSUER
  });
  for (const action of [
    'register', 'login', 'verify_email', 'password_reset_request',
    'password_reset_complete', 'password_change', 'account_deactivate'
  ]) {
    await events.guardAttempt({ action, key: 'opaque-request-key' });
  }
  assert.equal(seen.length, 7);
});


test('audit-aware security events adapter can be injected directly into identity lifecycle service', async () => {
  const audits = [];
  const events = createIdentitySecurityEvents({
    rateLimiter: {
      async consume() { return { allowed: false, retryAfterSeconds: 30 }; }
    },
    auditLog: {
      async record(event) { audits.push(event); return { id: 'audit-1' }; }
    },
    issuer: ISSUER
  });
  const result = await events.consume({
    action: 'password_reset_request',
    key: 'normalized-email-request-key'
  });
  assert.equal(result.allowed, false);
  assert.equal(result.retryAfterSeconds, 30);
  assert.equal(audits.length, 1);
  assert.equal(audits[0].eventType, 'rate_limit_triggered');
  assert.equal(JSON.stringify(audits[0]).includes('normalized-email-request-key'), false);
});

test('audit-aware rate-limit adapter fails closed when audit persistence fails', async () => {
  const events = createIdentitySecurityEvents({
    rateLimiter: { async consume() { return { allowed: false, retryAfterSeconds: 30 }; } },
    auditLog: { async record() { throw new Error('audit database unavailable'); } },
    issuer: ISSUER
  });
  await assert.rejects(events.consume({ action: 'login', key: 'account-key' }), /audit database unavailable/);
});

test('audit-aware rate-limit adapter does not record successful attempts', async () => {
  let records = 0;
  const events = createIdentitySecurityEvents({
    rateLimiter: { async consume() { return { allowed: true, retryAfterSeconds: 0 }; } },
    auditLog: { async record() { records += 1; } }, issuer: ISSUER
  });
  const result = await events.consume({ action: 'register', key: 'email-key' });
  assert.equal(result.allowed, true);
  assert.equal(records, 0);
});
