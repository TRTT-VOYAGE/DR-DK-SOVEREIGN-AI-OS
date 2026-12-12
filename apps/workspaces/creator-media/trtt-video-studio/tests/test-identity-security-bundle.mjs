import test from 'node:test';
import assert from 'node:assert/strict';
import { createVideoStudioIdentitySecurityBundle } from '../prototype/identity-security-bundle.mjs';

const rateKey = Buffer.alloc(32, 1);
const auditKey = Buffer.alloc(32, 2);
const issuer = 'https://identity.trttvoyage.test';

function pool() {
  const calls = [];
  return {
    calls,
    async query(sql, values) { calls.push({ sql, values }); return { rows: [], rowCount: 0 }; },
    async connect() {
      return {
        async query(sql, values) { calls.push({ sql, values }); return { rows: [], rowCount: 0 }; },
        release() {}
      };
    }
  };
}

function validOptions(overrides = {}) {
  return {
    pool: pool(),
    accounts: { async findAccountById() { return null; } },
    authenticate: async () => null,
    identityIssuer: issuer,
    rateLimitKey: rateKey,
    auditFingerprintKey: auditKey,
    compromisedPasswordChecker: { async isCompromised() { return false; } },
    ...overrides
  };
}

test('security bundle composes all PostgreSQL and application adapters', () => {
  const bundle = createVideoStudioIdentitySecurityBundle(validOptions());
  for (const name of [
    'rateLimitRepository', 'auditRepository', 'sessionRepository', 'atomicLifecycle',
    'rawRateLimiter', 'rateLimiter', 'auditLog', 'securityEvents',
    'credentialPolicy', 'principalResolver', 'sessionManager'
  ]) assert.ok(bundle[name], name);
  assert.equal(Object.isFrozen(bundle), true);
});

test('security bundle requires a pool that supports query and transactions', () => {
  assert.throws(() => createVideoStudioIdentitySecurityBundle(validOptions({ pool: {} })), /PostgreSQL pool/);
  assert.throws(() => createVideoStudioIdentitySecurityBundle(validOptions({
    pool: { async query() { return { rows: [] }; } }
  })), /PostgreSQL pool/);
});

test('security bundle requires account lookup and session authentication adapters', () => {
  assert.throws(() => createVideoStudioIdentitySecurityBundle(validOptions({ accounts: {} })), /findAccountById/);
  assert.throws(() => createVideoStudioIdentitySecurityBundle(validOptions({ authenticate: null })), /authenticate/);
});

test('security bundle pins HTTPS identity issuer', () => {
  assert.throws(() => createVideoStudioIdentitySecurityBundle(validOptions({
    identityIssuer: 'http://identity.test'
  })), /HTTPS/);
});

test('security bundle requires separate 256-bit rate and audit keys', () => {
  assert.throws(() => createVideoStudioIdentitySecurityBundle(validOptions({
    rateLimitKey: Buffer.alloc(16, 1)
  })), /256 bits/);
  assert.throws(() => createVideoStudioIdentitySecurityBundle(validOptions({
    auditFingerprintKey: Buffer.alloc(16, 2)
  })), /256 bits/);
  assert.throws(() => createVideoStudioIdentitySecurityBundle(validOptions({
    auditFingerprintKey: rateKey
  })), /must be distinct/);
});

test('security bundle requires a local compromised-password checker by default', () => {
  assert.throws(() => createVideoStudioIdentitySecurityBundle(validOptions({
    compromisedPasswordChecker: null
  })), /local compromised-password checker/);
});

test('security bundle can explicitly disable compromised-password lookup for isolated test deployments', async () => {
  const bundle = createVideoStudioIdentitySecurityBundle(validOptions({
    compromisedPasswordChecker: null,
    requireCompromisedCheck: false
  }));
  const result = await bundle.credentialPolicy.evaluate('a sufficiently long unique passphrase');
  assert.equal(result.accepted, true);
});

test('security bundle exposes an audit-aware rate limiter compatible with lifecycle consume contract', async () => {
  const database = pool();
  database.query = async (sql, values) => {
    database.calls.push({ sql, values });
    return { rows: [{ hits: 1, blocked_until: null }], rowCount: 1 };
  };
  const bundle = createVideoStudioIdentitySecurityBundle(validOptions({ pool: database }));
  const decision = await bundle.rateLimiter.consume({
    action: 'login',
    key: 'normalized-email-or-account-key'
  });
  assert.equal(decision.allowed, true);
});

test('security bundle exposes exact raw repositories for operational checks', () => {
  const bundle = createVideoStudioIdentitySecurityBundle(validOptions());
  assert.equal(typeof bundle.rateLimitRepository.pruneExpired, 'function');
  assert.equal(typeof bundle.auditRepository.listEvents, 'function');
  assert.equal(typeof bundle.sessionRepository.revokeAllSessionsForSubject, 'function');
});

test('security bundle does not issue database calls during construction', () => {
  const database = pool();
  createVideoStudioIdentitySecurityBundle(validOptions({ pool: database }));
  assert.equal(database.calls.length, 0);
});

test('security bundle rejects a non-function clock before returning components', () => {
  assert.throws(() => createVideoStudioIdentitySecurityBundle(validOptions({ clock: 10 })), /clock/);
});
