import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdentitySessionManager } from '../prototype/identity-session-manager.mjs';

const principal = Object.freeze({
  authenticated: true,
  issuer: 'https://identity.trttvoyage.test',
  subject: 'account-1'
});

function fixture({ rows = [] } = {}) {
  const calls = [];
  const repository = {
    async listActiveSessionsForSubject(input) {
      calls.push(['list', structuredClone(input)]);
      return structuredClone(rows);
    },
    async revokeSessionForSubject(input) {
      calls.push(['revoke', structuredClone(input)]);
      return input.sessionId === 'session-1';
    },
    async revokeOtherSessionsForSubject(input) {
      calls.push(['revokeOthers', structuredClone(input)]);
      return 3;
    },
    async revokeAllSessionsForSubject(input) {
      calls.push(['revokeAll', structuredClone(input)]);
      return 4;
    }
  };
  const manager = createIdentitySessionManager({
    repository, clock: () => 1_800_000_000_000
  });
  return { manager, calls };
}

const rows = [
  { id: 'session-1', createdAt: 100, expiresAt: 500, lastSeenAt: 400, deviceLabel: '  Pixel\u0000  ', platform: 'Android', browser: 'Chrome' },
  { id: 'session-2', createdAt: 110, expiresAt: 510, lastSeenAt: null, deviceLabel: null, platform: null, browser: null }
];

test('session manager requires all repository operations and a clock', () => {
  assert.throws(() => createIdentitySessionManager(), /repository/);
  const methods = {
    listActiveSessionsForSubject() {},
    revokeSessionForSubject() {},
    revokeOtherSessionsForSubject() {},
    revokeAllSessionsForSubject() {}
  };
  assert.throws(() => createIdentitySessionManager({ repository: methods, clock: 1 }), /clock/);
});

test('session manager rejects unverified principals on every operation', async () => {
  const { manager } = fixture({ rows });
  const invalid = { authenticated: false, issuer: principal.issuer, subject: principal.subject };
  await assert.rejects(manager.list({ principal: invalid }), /verified identity principal/);
  await assert.rejects(manager.revoke({ principal: invalid, sessionId: 'session-1' }), /verified identity principal/);
  await assert.rejects(manager.revokeOthers({ principal: invalid, currentSessionId: 'session-1' }), /verified identity principal/);
  await assert.rejects(manager.revokeAll({ principal: invalid }), /verified identity principal/);
});

test('session manager requires HTTPS issuer and non-empty subject', async () => {
  const { manager } = fixture();
  await assert.rejects(manager.list({
    principal: { authenticated: true, issuer: 'http://identity.test', subject: 'account-1' }
  }), /verified identity principal/);
  await assert.rejects(manager.list({
    principal: { authenticated: true, issuer: principal.issuer, subject: '' }
  }), /verified identity principal/);
});

test('session manager lists only safe metadata and marks current session', async () => {
  const { manager, calls } = fixture({ rows });
  const result = await manager.list({ principal, currentSessionId: 'session-1' });
  assert.equal(result.length, 2);
  assert.equal(result[0].current, true);
  assert.equal(result[1].current, false);
  assert.equal(result[0].deviceLabel, 'Pixel');
  assert.equal(Object.hasOwn(result[0], 'tokenHash'), false);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result[0]), true);
  assert.equal(calls[0][1].issuer, principal.issuer);
  assert.equal(calls[0][1].subject, principal.subject);
  assert.equal(calls[0][1].now, 1_800_000_000);
});

test('session manager rejects malformed session rows instead of returning partial data', async () => {
  const { manager } = fixture({ rows: [{ id: '../bad', createdAt: 1, expiresAt: 2 }] });
  await assert.rejects(manager.list({ principal }), /malformed row/);
});

test('session manager bounds page size and current session ID', async () => {
  const { manager } = fixture({ rows });
  await assert.rejects(manager.list({ principal, limit: 0 }), /page limit/);
  await assert.rejects(manager.list({ principal, limit: 101 }), /page limit/);
  await assert.rejects(manager.list({ principal, currentSessionId: '../bad' }), /Current session id/);
});

test('session manager rejects repository pages larger than requested', async () => {
  const { manager } = fixture({ rows: Array.from({ length: 3 }, (_, index) => ({
    id: 'session-' + (index + 1), createdAt: 1, expiresAt: 2
  })) });
  await assert.rejects(manager.list({ principal, limit: 2 }), /invalid page/);
});

test('session manager revokes a session only through scoped repository contract', async () => {
  const { manager, calls } = fixture();
  assert.equal(await manager.revoke({ principal, sessionId: 'session-1' }), true);
  assert.deepEqual(calls[0], ['revoke', {
    issuer: principal.issuer, subject: principal.subject,
    sessionId: 'session-1', revokedAt: 1_800_000_000
  }]);
});

test('session manager validates target session identifier before repository call', async () => {
  const { manager, calls } = fixture();
  await assert.rejects(manager.revoke({ principal, sessionId: '../other-account' }), /Session id/);
  assert.equal(calls.length, 0);
});

test('session manager revokes other sessions while preserving current session', async () => {
  const { manager, calls } = fixture();
  const count = await manager.revokeOthers({ principal, currentSessionId: 'session-current' });
  assert.equal(count, 3);
  assert.deepEqual(calls[0], ['revokeOthers', {
    issuer: principal.issuer, subject: principal.subject,
    currentSessionId: 'session-current', revokedAt: 1_800_000_000
  }]);
});

test('session manager requires current session identifier for revoke-others', async () => {
  const { manager, calls } = fixture();
  await assert.rejects(manager.revokeOthers({ principal }), /Current session id/);
  assert.equal(calls.length, 0);
});

test('session manager supports account-wide revocation', async () => {
  const { manager, calls } = fixture();
  const count = await manager.revokeAll({ principal });
  assert.equal(count, 4);
  assert.deepEqual(calls[0], ['revokeAll', {
    issuer: principal.issuer, subject: principal.subject,
    revokedAt: 1_800_000_000
  }]);
});

test('session manager rejects invalid repository return types and timestamps', async () => {
  const invalidPage = createIdentitySessionManager({
    repository: {
      async listActiveSessionsForSubject() { return 'not-an-array'; },
      async revokeSessionForSubject() { return false; },
      async revokeOtherSessionsForSubject() { return 0; },
      async revokeAllSessionsForSubject() { return 0; }
    }
  });
  await assert.rejects(invalidPage.list({ principal }), /invalid page/);
  const invalidTime = createIdentitySessionManager({
    repository: {
      async listActiveSessionsForSubject() { return [{ id: 'session-1', createdAt: -1, expiresAt: 2 }]; },
      async revokeSessionForSubject() { return false; },
      async revokeOtherSessionsForSubject() { return 0; },
      async revokeAllSessionsForSubject() { return 0; }
    }
  });
  await assert.rejects(invalidTime.list({ principal }), /non-negative/);
});
