const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;
const SESSION_ID = /^[A-Za-z0-9-]{1,128}$/;

function requiredAdapter(repository) {
  const methods = ['listActiveSessionsForSubject', 'revokeSessionForSubject',
    'revokeOtherSessionsForSubject', 'revokeAllSessionsForSubject'];
  if (!repository || methods.some(method => typeof repository[method] !== 'function')) {
    throw new TypeError('Identity session inventory repository is incomplete.');
  }
  return repository;
}

function principal(value) {
  if (!value || value.authenticated !== true || typeof value.issuer !== 'string' ||
      !value.issuer.startsWith('https://') || typeof value.subject !== 'string' ||
      !value.subject || value.subject.length > 512) {
    const error = new Error('A verified identity principal is required.');
    error.code = 'UNAUTHENTICATED';
    error.status = 401;
    throw error;
  }
  return Object.freeze({ issuer: value.issuer, subject: value.subject });
}

function safeEpoch(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(label + ' must be a non-negative safe integer.');
  return value;
}

function safeLabel(value, maximum = 64) {
  if (typeof value !== 'string') return null;
  const normalized = value.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return normalized ? normalized.slice(0, maximum) : null;
}

function publicSession(row, currentSessionId) {
  if (!row || typeof row.id !== 'string' || !SESSION_ID.test(row.id) ||
      !Number.isSafeInteger(row.createdAt) || !Number.isSafeInteger(row.expiresAt)) {
    throw new Error('Session inventory repository returned a malformed row.');
  }
  const createdAt = safeEpoch(row.createdAt, 'Created at');
  const expiresAt = safeEpoch(row.expiresAt, 'Expiry time');
  if (expiresAt <= createdAt) throw new Error('Session expiry must follow its creation time.');
  return Object.freeze({
    id: row.id,
    createdAt,
    expiresAt,
    lastSeenAt: row.lastSeenAt == null ? null : safeEpoch(row.lastSeenAt, 'Last seen time'),
    current: row.id === currentSessionId,
    deviceLabel: safeLabel(row.deviceLabel),
    platform: safeLabel(row.platform, 32),
    browser: safeLabel(row.browser, 32)
  });
}

/**
 * Account-scoped session inventory and revocation. A caller can only see or
 * revoke sessions belonging to the authenticated issuer/subject pair.
 */
export function createIdentitySessionManager({ repository, clock = () => Date.now() } = {}) {
  requiredAdapter(repository);
  if (typeof clock !== 'function') throw new TypeError('Session manager clock must be a function.');

  function nowSeconds() {
    return Math.floor(safeEpoch(clock(), 'Clock value') / 1000);
  }

  async function list({ principal: inputPrincipal, currentSessionId = null, limit = DEFAULT_PAGE_SIZE } = {}) {
    const owner = principal(inputPrincipal);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) throw new RangeError('Session page limit is invalid.');
    if (currentSessionId !== null && (typeof currentSessionId !== 'string' || !SESSION_ID.test(currentSessionId))) {
      throw new TypeError('Current session id is invalid.');
    }
    const rows = await repository.listActiveSessionsForSubject({
      issuer: owner.issuer, subject: owner.subject, now: nowSeconds(), limit
    });
    if (!Array.isArray(rows) || rows.length > limit) throw new Error('Session repository returned an invalid page.');
    return Object.freeze(rows.map(row => publicSession(row, currentSessionId)));
  }

  async function revoke({ principal: inputPrincipal, sessionId } = {}) {
    const owner = principal(inputPrincipal);
    if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) throw new TypeError('Session id is invalid.');
    return repository.revokeSessionForSubject({
      issuer: owner.issuer, subject: owner.subject, sessionId, revokedAt: nowSeconds()
    });
  }

  async function revokeOthers({ principal: inputPrincipal, currentSessionId } = {}) {
    const owner = principal(inputPrincipal);
    if (typeof currentSessionId !== 'string' || !SESSION_ID.test(currentSessionId)) {
      throw new TypeError('Current session id is required to preserve the active device.');
    }
    return repository.revokeOtherSessionsForSubject({
      issuer: owner.issuer, subject: owner.subject, currentSessionId, revokedAt: nowSeconds()
    });
  }

  async function revokeAll({ principal: inputPrincipal } = {}) {
    const owner = principal(inputPrincipal);
    return repository.revokeAllSessionsForSubject({
      issuer: owner.issuer, subject: owner.subject, revokedAt: nowSeconds()
    });
  }

  return Object.freeze({ list, revoke, revokeOthers, revokeAll });
}
