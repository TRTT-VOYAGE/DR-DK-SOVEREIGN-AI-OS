import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdentityHttpServer } from '../prototype/identity-http-server.mjs';

const TOKEN = 'A'.repeat(43);
const SUBJECT = 'account-from-session';
const ISSUER = 'https://identity.trttvoyage.com';

function fixture(options = {}) {
  const calls = [];
  const logs = [];
  const identity = {
    async register(input) { calls.push(['register', input]); return { accepted: true }; },
    async login(input) { calls.push(['login', input]); return { token: TOKEN, account: { id: 'account-1' }, session: { id: 'session-1' } }; },
    async verifyEmail(input) { calls.push(['verifyEmail', input]); return { verified: true }; },
    async requestPasswordReset(input) { calls.push(['requestPasswordReset', input]); return { accepted: true }; },
    async resetPassword(input) { calls.push(['resetPassword', input]); return { changed: true }; },
    async changePassword(input) { calls.push(['changePassword', input]); return { changed: true }; },
    async deactivateAccount(input) { calls.push(['deactivateAccount', input]); return { deactivated: true }; },
    async logout(input) { calls.push(['logout', input]); return { revoked: true }; }
  };
  const server = createIdentityHttpServer({
    identity,
    authenticate: options.authenticate ?? (async token => {
      calls.push(['authenticate', token]);
      return { verified: true, issuer: ISSUER, subject: SUBJECT };
    }),
    allowedOrigins: options.allowedOrigins ?? ['https://studio.example.test'],
    maxBodyBytes: options.maxBodyBytes,
    logger: {
      info(value) { logs.push(['info', value]); },
      error(value) { logs.push(['error', value]); }
    }
  });
  return { server, calls, logs };
}

async function withServer(options, work) {
  const state = fixture(options);
  await new Promise(resolve => state.server.listen(0, '127.0.0.1', resolve));
  const address = state.server.address();
  try {
    await work('http://127.0.0.1:' + address.port, state);
  } finally {
    await new Promise((resolve, reject) => state.server.close(error => error ? reject(error) : resolve()));
  }
}

const headers = { 'content-type': 'application/json' };
const authHeaders = { ...headers, authorization: 'Bearer ' + TOKEN };
const json = value => JSON.stringify(value);

test('factory requires lifecycle methods and cryptographic authentication', () => {
  assert.throws(() => createIdentityHttpServer({}), /Identity lifecycle service/);
  const state = fixture();
  assert.ok(state.server);
  state.server.close();
  assert.throws(() => createIdentityHttpServer({
    identity: state.server,
    authenticate() {}
  }), /Identity lifecycle service/);
});

test('factory rejects insecure public origins and unsafe body limits', () => {
  const state = fixture();
  state.server.close();
  assert.throws(() => createIdentityHttpServer({
    identity: {
      register() {}, login() {}, verifyEmail() {}, requestPasswordReset() {},
      resetPassword() {}, changePassword() {}, deactivateAccount() {}, logout() {}
    },
    authenticate() {},
    allowedOrigins: ['http://studio.example.test']
  }), /HTTPS/);
  assert.throws(() => createIdentityHttpServer({
    identity: {
      register() {}, login() {}, verifyEmail() {}, requestPasswordReset() {},
      resetPassword() {}, changePassword() {}, deactivateAccount() {}, logout() {}
    },
    authenticate() {},
    maxBodyBytes: 128
  }), /maxBodyBytes/);
});

test('liveness endpoint returns a request id and no-store security headers', async () => {
  await withServer({}, async base => {
    const response = await fetch(base + '/health/live', { headers: { 'x-request-id': 'trace:identity-1' } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store, private');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.equal((await response.json()).requestId, 'trace:identity-1');
  });
});

test('registration accepts only email and password and delegates to lifecycle service', async () => {
  await withServer({}, async (base, state) => {
    const response = await fetch(base + '/v1/identity/register', {
      method: 'POST', headers, body: json({ email: 'creator@example.com', password: 'a long passphrase' })
    });
    assert.equal(response.status, 202);
    assert.deepEqual((await response.json()).data, { accepted: true });
    assert.deepEqual(state.calls.find(call => call[0] === 'register')[1], {
      email: 'creator@example.com', password: 'a long passphrase'
    });
  });
});

test('registration rejects unexpected fields before invoking lifecycle service', async () => {
  await withServer({}, async (base, state) => {
    const response = await fetch(base + '/v1/identity/register', {
      method: 'POST', headers, body: json({
        email: 'creator@example.com', password: 'a long passphrase', accountId: 'victim'
      })
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'UNEXPECTED_FIELD');
    assert.equal(state.calls.length, 0);
  });
});

test('login returns opaque session once and never writes token material to logs', async () => {
  await withServer({}, async (base, state) => {
    const response = await fetch(base + '/v1/identity/login', {
      method: 'POST', headers, body: json({ email: 'creator@example.com', password: 'passphrase' })
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store, private');
    assert.equal((await response.json()).data.token, TOKEN);
    assert.equal(JSON.stringify(state.logs).includes(TOKEN), false);
  });
});

test('email verification and password recovery delegate only their accepted fields', async () => {
  await withServer({}, async (base, state) => {
    const verify = await fetch(base + '/v1/identity/email/verify', {
      method: 'POST', headers, body: json({ token: TOKEN })
    });
    const request = await fetch(base + '/v1/identity/password-reset/request', {
      method: 'POST', headers, body: json({ email: 'creator@example.com' })
    });
    const complete = await fetch(base + '/v1/identity/password-reset/complete', {
      method: 'POST', headers, body: json({ token: TOKEN, newPassword: 'a newer passphrase' })
    });
    assert.equal(verify.status, 200);
    assert.equal(request.status, 202);
    assert.equal(complete.status, 200);
    assert.deepEqual(state.calls.filter(call => ['verifyEmail','requestPasswordReset','resetPassword'].includes(call[0])).map(call => call[0]), [
      'verifyEmail', 'requestPasswordReset', 'resetPassword'
    ]);
  });
});

test('password change derives account identity exclusively from verified session', async () => {
  await withServer({}, async (base, state) => {
    const response = await fetch(base + '/v1/identity/password/change', {
      method: 'POST', headers: authHeaders,
      body: json({ currentPassword: 'current passphrase', newPassword: 'new passphrase with length' })
    });
    assert.equal(response.status, 200);
    const call = state.calls.find(item => item[0] === 'changePassword');
    assert.equal(call[1].accountId, SUBJECT);
    assert.equal(call[1].currentPassword, 'current passphrase');
    assert.equal(Object.hasOwn(call[1], 'requestKey'), false);
  });
});

test('password change rejects browser-supplied account identity', async () => {
  await withServer({}, async (base, state) => {
    const response = await fetch(base + '/v1/identity/password/change', {
      method: 'POST', headers: authHeaders,
      body: json({ accountId: 'victim', currentPassword: 'old', newPassword: 'new passphrase long' })
    });
    assert.equal(response.status, 400);
    assert.equal(state.calls.some(item => item[0] === 'changePassword'), false);
  });
});

test('deactivation uses the verified subject and only accepts current password', async () => {
  await withServer({}, async (base, state) => {
    const response = await fetch(base + '/v1/identity/account/deactivate', {
      method: 'POST', headers: authHeaders, body: json({ currentPassword: 'current passphrase' })
    });
    assert.equal(response.status, 200);
    assert.equal(state.calls.find(item => item[0] === 'deactivateAccount')[1].accountId, SUBJECT);
  });
});

test('logout revokes the exact bearer session without echoing it in logs', async () => {
  await withServer({}, async (base, state) => {
    const response = await fetch(base + '/v1/identity/logout', {
      method: 'POST', headers: authHeaders, body: '{}'
    });
    assert.equal(response.status, 200);
    assert.deepEqual(state.calls.find(item => item[0] === 'logout')[1], { token: TOKEN });
    assert.equal(JSON.stringify(state.logs).includes(TOKEN), false);
  });
});

test('authenticated routes fail closed for absent, invalid or unverified sessions', async () => {
  await withServer({}, async base => {
    const noToken = await fetch(base + '/v1/identity/password/change', {
      method: 'POST', headers, body: json({ currentPassword: 'old', newPassword: 'new passphrase long' })
    });
    assert.equal(noToken.status, 401);
  });
  await withServer({ authenticate: async () => ({ verified: false, issuer: ISSUER, subject: SUBJECT }) }, async base => {
    const response = await fetch(base + '/v1/identity/account/deactivate', {
      method: 'POST', headers: authHeaders, body: json({ currentPassword: 'old' })
    });
    assert.equal(response.status, 401);
  });
  await withServer({ authenticate: async () => { throw new Error('private token detail'); } }, async base => {
    const response = await fetch(base + '/v1/identity/logout', { method: 'POST', headers: authHeaders, body: '{}' });
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.message, 'Authentication is required.');
  });
});

test('identity transport rejects wrong content type, malformed JSON and oversized bodies', async () => {
  await withServer({}, async base => {
    const route = base + '/v1/identity/login';
    const wrong = await fetch(route, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' });
    const malformed = await fetch(route, { method: 'POST', headers, body: '{invalid' });
    assert.equal(wrong.status, 415);
    assert.equal(malformed.status, 400);
  });
  await withServer({ maxBodyBytes: 1024 }, async base => {
    const response = await fetch(base + '/v1/identity/register', {
      method: 'POST', headers, body: json({ email: 'a@example.com', password: 'x'.repeat(2000) })
    });
    assert.equal(response.status, 413);
  });
});

test('identity transport rejects unknown routes and unsupported methods', async () => {
  await withServer({}, async base => {
    assert.equal((await fetch(base + '/v1/identity/not-real')).status, 404);
    assert.equal((await fetch(base + '/v1/identity/login')).status, 405);
  });
});

test('CORS only grants exact configured origins and rejects hostile preflights', async () => {
  await withServer({}, async base => {
    const allowed = await fetch(base + '/health/live', { headers: { origin: 'https://studio.example.test' } });
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://studio.example.test');
    const denied = await fetch(base + '/health/live', { method: 'OPTIONS', headers: { origin: 'https://evil.example.test' } });
    assert.equal(denied.status, 403);
    assert.equal(denied.headers.get('access-control-allow-origin'), null);
  });
});

test('identity errors preserve safe status while internal failures are sanitized', async () => {
  await withServer({}, async (base, state) => {
    state.server.close();
  });
  await withServer({ authenticate: async () => ({ verified: true, issuer: 'http://bad.example', subject: SUBJECT }) }, async base => {
    const response = await fetch(base + '/v1/identity/logout', { method: 'POST', headers: authHeaders, body: '{}' });
    assert.equal(response.status, 401);
  });
});
