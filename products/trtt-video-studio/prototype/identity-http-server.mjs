import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const DEFAULT_BODY_LIMIT = 16 * 1024;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const REQUEST_ID = /^[A-Za-z0-9._:-]{1,128}$/;
const BEARER = /^Bearer ([A-Za-z0-9_-]{43})$/;
const JSON_TYPE = /^application\/json(?:\s*;\s*charset=utf-8)?$/i;

export class IdentityHttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'IdentityHttpError';
    this.status = status;
    this.code = code;
  }
}

function exactKeys(value, allowed, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new IdentityHttpError(400, 'INVALID_REQUEST', label + ' must be a JSON object.');
  }
  if (Object.keys(value).some(key => !allowed.includes(key))) {
    throw new IdentityHttpError(400, 'UNEXPECTED_FIELD', label + ' contains an unsupported field.');
  }
  return value;
}

function safeOrigin(value) {
  let parsed;
  try { parsed = new URL(value); }
  catch { throw new TypeError('Allowed origins must be absolute HTTP(S) origins.'); }
  if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password ||
      parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new TypeError('Allowed origins must be bare HTTP(S) origins.');
  }
  if (parsed.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)) {
    throw new TypeError('Non-local identity origins must use HTTPS.');
  }
  return parsed.origin;
}

function send(res, status, value, headers = {}) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store, private',
    pragma: 'no-cache',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'cross-origin-resource-policy': 'same-site',
    'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
    'x-frame-options': 'DENY',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    ...headers
  });
  res.end(body);
}

function requestId(req) {
  const value = req.headers['x-request-id'];
  return typeof value === 'string' && REQUEST_ID.test(value) ? value : randomUUID();
}

async function readJson(req, limit) {
  const type = req.headers['content-type'] ?? '';
  if (!JSON_TYPE.test(type)) throw new IdentityHttpError(415, 'JSON_REQUIRED', 'Content-Type application/json is required.');
  const declared = req.headers['content-length'];
  if (declared !== undefined && (!/^\d+$/.test(declared) || Number(declared) > limit)) {
    throw new IdentityHttpError(413, 'BODY_TOO_LARGE', 'Request body exceeds the configured limit.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new IdentityHttpError(413, 'BODY_TOO_LARGE', 'Request body exceeds the configured limit.');
    chunks.push(chunk);
  }
  if (size === 0) throw new IdentityHttpError(400, 'EMPTY_BODY', 'A JSON request body is required.');
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Object required.');
    return value;
  } catch {
    throw new IdentityHttpError(400, 'INVALID_JSON', 'Request body must be a valid JSON object.');
  }
}

function bearer(req) {
  const value = req.headers.authorization;
  const match = typeof value === 'string' ? value.match(BEARER) : null;
  if (!match || !TOKEN.test(match[1])) {
    throw new IdentityHttpError(401, 'UNAUTHENTICATED', 'A valid bearer session is required.');
  }
  return match[1];
}

function statusFor(error) {
  if (Number.isInteger(error?.status) && error.status >= 400 && error.status <= 599) return error.status;
  if (error?.code === 'RATE_LIMITED') return 429;
  if (error?.code === 'INVALID_CREDENTIALS' || error?.code === 'UNAUTHENTICATED') return 401;
  if (error?.code === 'INVALID_CHALLENGE') return 400;
  if (error?.code === 'ACCOUNT_STATE_INVALID' || error?.code === 'ACCOUNT_STATE_CONFLICT') return 409;
  if (error?.name === 'TypeError' || error?.name === 'RangeError') return 400;
  return 500;
}

function publicError(error, status) {
  return {
    error: {
      code: status >= 500 ? 'INTERNAL_ERROR' : (error.code ?? 'REQUEST_ERROR'),
      message: status >= 500 ? 'An internal error occurred.' : error.message
    }
  };
}

function requireMethods(service, methods) {
  if (!service || methods.some(method => typeof service[method] !== 'function')) {
    throw new TypeError('Identity lifecycle service is incomplete.');
  }
}

/**
 * HTTP transport for the T14 identity lifecycle.
 *
 * The lifecycle service owns password verification, account state, challenge
 * consumption, rate limiting, mail delivery and session revocation. This
 * transport only validates the wire contract and binds authenticated account
 * identity to the opaque session subject. It never accepts accountId from a
 * password-change or deactivation request body.
 *
 * The login token is returned once in a no-store response. Deployments must
 * use TLS, redact Authorization headers at the edge, and keep request bodies
 * out of access logs. Browser cookie/CSRF policy is deliberately not implied.
 */
export function createIdentityHttpServer({
  identity,
  authenticate,
  identityIssuer,
  allowedOrigins = [],
  maxBodyBytes = DEFAULT_BODY_LIMIT,
  logger = { info() {}, error() {} },
  serverFactory = createServer
} = {}) {
  requireMethods(identity, [
    'register', 'login', 'verifyEmail', 'requestPasswordReset',
    'resetPassword', 'changePassword', 'deactivateAccount', 'logout'
  ]);
  if (typeof authenticate !== 'function') throw new TypeError('A cryptographic session authentication adapter is required.');
  if (typeof identityIssuer !== 'string' || !identityIssuer.startsWith('https://') || identityIssuer.length > 512) {
    throw new TypeError('A configured HTTPS identity issuer is required.');
  }
  if (!Number.isSafeInteger(maxBodyBytes) || maxBodyBytes < 1024 || maxBodyBytes > 64 * 1024) {
    throw new RangeError('maxBodyBytes must be between 1 KiB and 64 KiB.');
  }
  if (!logger || typeof logger.info !== 'function' || typeof logger.error !== 'function') {
    throw new TypeError('A structured logger is required.');
  }
  const origins = new Set(allowedOrigins.map(safeOrigin));

  async function verifiedSubject(req) {
    const token = bearer(req);
    let result;
    try { result = await authenticate(token); }
    catch { throw new IdentityHttpError(401, 'UNAUTHENTICATED', 'Authentication is required.'); }
    if (!result || result.verified !== true || typeof result.subject !== 'string' || !result.subject ||
        result.issuer !== identityIssuer) {
      throw new IdentityHttpError(401, 'UNAUTHENTICATED', 'Authentication is required.');
    }
    return { token, accountId: result.subject, issuer: result.issuer };
  }

  async function dispatch(req, res, rid) {
    const url = new URL(req.url ?? '/', 'http://identity.invalid');
    if (url.pathname === '/health/live' && req.method === 'GET') {
      return send(res, 200, { status: 'ok', requestId: rid });
    }
    const route = url.pathname;
    const method = req.method ?? 'GET';

    if (route === '/v1/identity/register' && method === 'POST') {
      const body = exactKeys(await readJson(req, maxBodyBytes), ['email', 'password'], 'Registration');
      const result = await identity.register({ email: body.email, password: body.password });
      return send(res, 202, { data: result, requestId: rid });
    }
    if (route === '/v1/identity/login' && method === 'POST') {
      const body = exactKeys(await readJson(req, maxBodyBytes), ['email', 'password'], 'Login');
      const result = await identity.login({ email: body.email, password: body.password });
      return send(res, 200, { data: result, requestId: rid });
    }
    if (route === '/v1/identity/email/verify' && method === 'POST') {
      const body = exactKeys(await readJson(req, maxBodyBytes), ['token'], 'Email verification');
      const result = await identity.verifyEmail({ token: body.token });
      return send(res, 200, { data: result, requestId: rid });
    }
    if (route === '/v1/identity/password-reset/request' && method === 'POST') {
      const body = exactKeys(await readJson(req, maxBodyBytes), ['email'], 'Password reset request');
      const result = await identity.requestPasswordReset({ email: body.email });
      return send(res, 202, { data: result, requestId: rid });
    }
    if (route === '/v1/identity/password-reset/complete' && method === 'POST') {
      const body = exactKeys(await readJson(req, maxBodyBytes), ['token', 'newPassword'], 'Password reset completion');
      const result = await identity.resetPassword({ token: body.token, newPassword: body.newPassword });
      return send(res, 200, { data: result, requestId: rid });
    }
    if (route === '/v1/identity/password/change' && method === 'POST') {
      const principal = await verifiedSubject(req);
      const body = exactKeys(await readJson(req, maxBodyBytes), ['currentPassword', 'newPassword'], 'Password change');
      const result = await identity.changePassword({
        accountId: principal.accountId,
        currentPassword: body.currentPassword,
        newPassword: body.newPassword,
              });
      return send(res, 200, { data: result, requestId: rid });
    }
    if (route === '/v1/identity/account/deactivate' && method === 'POST') {
      const principal = await verifiedSubject(req);
      const body = exactKeys(await readJson(req, maxBodyBytes), ['currentPassword'], 'Account deactivation');
      const result = await identity.deactivateAccount({
        accountId: principal.accountId,
        currentPassword: body.currentPassword
      });
      return send(res, 200, { data: result, requestId: rid });
    }
    if (route === '/v1/identity/logout' && method === 'POST') {
      const principal = await verifiedSubject(req);
      const result = await identity.logout({ token: principal.token });
      return send(res, 200, { data: result, requestId: rid });
    }
    const known = new Set([
      '/v1/identity/register', '/v1/identity/login', '/v1/identity/email/verify',
      '/v1/identity/password-reset/request', '/v1/identity/password-reset/complete',
      '/v1/identity/password/change', '/v1/identity/account/deactivate',
      '/v1/identity/logout'
    ]);
    if (known.has(route)) throw new IdentityHttpError(405, 'METHOD_NOT_ALLOWED', 'HTTP method is not allowed for this route.');
    throw new IdentityHttpError(404, 'NOT_FOUND', 'Route not found.');
  }

  const server = serverFactory(async (req, res) => {
    const rid = requestId(req);
    const origin = req.headers.origin;
    if (origin && origins.has(origin)) {
      res.setHeader('access-control-allow-origin', origin);
      res.setHeader('vary', 'Origin');
      res.setHeader('access-control-allow-headers', 'Authorization, Content-Type, X-Request-Id');
      res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      if (!origin || !origins.has(origin)) return send(res, 403, publicError(new IdentityHttpError(403, 'ORIGIN_DENIED', 'Origin is not allowed.'), 403), { 'x-request-id': rid });
      res.writeHead(204, { 'cache-control': 'no-store', 'x-request-id': rid });
      return res.end();
    }
    try {
      await dispatch(req, res, rid);
      logger.info({ event: 'identity.request.completed', requestId: rid, method: req.method, path: new URL(req.url ?? '/', 'http://identity.invalid').pathname });
    } catch (error) {
      const status = statusFor(error);
      if (status >= 500) logger.error({ event: 'identity.request.failed', requestId: rid, code: 'INTERNAL_ERROR' });
      if (!res.headersSent) send(res, status, { ...publicError(error, status), requestId: rid }, { 'x-request-id': rid });
      else res.destroy();
    }
  });
  return server;
}
