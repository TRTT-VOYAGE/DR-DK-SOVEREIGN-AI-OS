import { randomUUID } from 'node:crypto';

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const BEARER = /^Bearer ([A-Za-z0-9_-]{43})$/;
const REQUEST_ID = /^[A-Za-z0-9._:-]{1,128}$/;

function requiredAdapter(value, method, label) {
  if (!value || typeof value[method] !== 'function') throw new TypeError(label + ' adapter is incomplete.');
  return value;
}

function unauthorized() {
  const error = new Error('A valid active identity session for a verified identity principal is required.');
  error.name = 'IdentityAuthenticationError';
  error.code = 'UNAUTHENTICATED';
  error.status = 401;
  return error;
}

function parseBearer(headers = {}) {
  const value = headers.authorization;
  if (typeof value !== 'string') throw unauthorized();
  const match = value.match(BEARER);
  if (!match || !TOKEN.test(match[1])) throw unauthorized();
  return match[1];
}

/**
 * Resolves a request principal from a cryptographically verified opaque
 * session and a current account record. Browser-provided subject, account,
 * tenant, role and verification flags are never accepted as authority.
 */
export function createIdentityPrincipalResolver({
  authenticate,
  accounts,
  identityIssuer,
  requireVerifiedEmail = true
} = {}) {
  if (typeof authenticate !== 'function') throw new TypeError('Session authentication function is required.');
  requiredAdapter(accounts, 'findAccountById', 'Account repository');
  if (typeof identityIssuer !== 'string' || !identityIssuer.startsWith('https://') || identityIssuer.length > 512) {
    throw new TypeError('A pinned HTTPS identity issuer is required.');
  }
  if (typeof requireVerifiedEmail !== 'boolean') throw new TypeError('requireVerifiedEmail must be boolean.');

  async function resolve(request) {
    const token = parseBearer(request?.headers);
    const identity = await authenticate(token);
    if (!identity || identity.verified !== true || identity.issuer !== identityIssuer ||
        typeof identity.subject !== 'string' || !identity.subject ||
        identity.subject.length > 512) throw unauthorized();
    const account = await accounts.findAccountById({ accountId: identity.subject });
    if (!account || account.id !== identity.subject || account.status !== 'active' ||
        (requireVerifiedEmail && account.emailVerifiedAt == null)) throw unauthorized();
    if (identity.session && (typeof identity.session.id !== 'string' ||
        !Number.isSafeInteger(identity.session.expiresAt))) throw unauthorized();
    return Object.freeze({
      authenticated: true,
      issuer: identityIssuer,
      subject: account.id,
      accountId: account.id,
      emailVerified: account.emailVerifiedAt != null,
      sessionId: identity.session?.id ?? null,
      sessionExpiresAt: identity.session?.expiresAt ?? null
    });
  }

  return Object.freeze({ resolve });
}

/**
 * Builds a request-scoped immutable context. Request IDs are correlation
 * metadata only and are never treated as an authorization credential.
 */
export function createIdentityRequestContext({ principal, requestId } = {}) {
  if (!principal || principal.authenticated !== true ||
      typeof principal.subject !== 'string' || principal.subject !== principal.accountId) {
    throw unauthorized();
  }
  const id = requestId === undefined ? randomUUID() : requestId;
  if (typeof id !== 'string' || !REQUEST_ID.test(id)) throw new TypeError('Request id is invalid.');
  return Object.freeze({
    requestId: id,
    principal: Object.freeze({ ...principal })
  });
}

/**
 * Adapter for HTTP route handlers. Authentication failures are normalized;
 * application errors from the handler are allowed to propagate unchanged.
 */
export function createAuthenticatedHandler({ resolver, handler } = {}) {
  if (!resolver || typeof resolver.resolve !== 'function') throw new TypeError('Identity principal resolver is required.');
  if (typeof handler !== 'function') throw new TypeError('Authenticated handler function is required.');
  return async request => {
    const principal = await resolver.resolve(request);
    const context = createIdentityRequestContext({ principal, requestId: request?.requestId });
    return handler(request, context);
  };
}
