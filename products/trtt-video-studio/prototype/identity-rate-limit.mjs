import { createHmac } from 'node:crypto';

export const IDENTITY_RATE_LIMIT_POLICIES = Object.freeze({
  register: Object.freeze({ key: { limit: 5, windowSeconds: 900, cooldownSeconds: 900 }, ip: { limit: 5, windowSeconds: 900, cooldownSeconds: 900 }, email: { limit: 3, windowSeconds: 3600, cooldownSeconds: 3600 } }),
  login: Object.freeze({ key: { limit: 8, windowSeconds: 900, cooldownSeconds: 1800 }, ip: { limit: 30, windowSeconds: 900, cooldownSeconds: 900 }, account: { limit: 8, windowSeconds: 900, cooldownSeconds: 1800 }, device: { limit: 20, windowSeconds: 900, cooldownSeconds: 900 } }),
  password_reset: Object.freeze({ ip: { limit: 10, windowSeconds: 3600, cooldownSeconds: 3600 }, account: { limit: 4, windowSeconds: 3600, cooldownSeconds: 3600 } }),
  verify_email: Object.freeze({ key: { limit: 8, windowSeconds: 3600, cooldownSeconds: 3600 }, ip: { limit: 10, windowSeconds: 3600, cooldownSeconds: 1800 }, account: { limit: 8, windowSeconds: 3600, cooldownSeconds: 3600 } }),
  change_password: Object.freeze({ ip: { limit: 10, windowSeconds: 900, cooldownSeconds: 900 }, account: { limit: 5, windowSeconds: 900, cooldownSeconds: 1800 } }),
  deactivate: Object.freeze({ ip: { limit: 5, windowSeconds: 3600, cooldownSeconds: 3600 }, account: { limit: 3, windowSeconds: 3600, cooldownSeconds: 7200 } }),
  password_reset_request: Object.freeze({ key: { limit: 4, windowSeconds: 3600, cooldownSeconds: 3600 } }),
  password_reset_complete: Object.freeze({ key: { limit: 6, windowSeconds: 3600, cooldownSeconds: 3600 } }),
  password_change: Object.freeze({ key: { limit: 5, windowSeconds: 900, cooldownSeconds: 1800 } }),
  account_deactivate: Object.freeze({ key: { limit: 3, windowSeconds: 3600, cooldownSeconds: 7200 } })
});

const ACTIONS = new Set(Object.keys(IDENTITY_RATE_LIMIT_POLICIES));
const DIMENSIONS = new Set(['ip', 'account', 'email', 'device', 'key']);
const HASH = /^[a-f0-9]{64}$/;
const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

function requiredAdapter(repository) {
  if (!repository || typeof repository.consumeBucket !== 'function') {
    throw new TypeError('Identity rate-limit repository must implement consumeBucket().');
  }
  return repository;
}

function safeEpoch(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(label + ' must be a non-negative safe integer.');
  return value;
}

function normalizeDimension(value, label, maximum = 512) {
  if (typeof value !== 'string' || value.length < 1 || value.length > maximum || value.trim() !== value) {
    throw new TypeError(label + ' is invalid.');
  }
  return value.normalize('NFKC').toLowerCase();
}

function hmac(key, value) {
  return createHmac('sha256', key).update(value, 'utf8').digest('hex');
}

function normalizePolicy(value, label) {
  if (!value || !Number.isSafeInteger(value.limit) || value.limit < 1 || value.limit > 10000 ||
      !Number.isSafeInteger(value.windowSeconds) || value.windowSeconds < 1 || value.windowSeconds > 86400 ||
      !Number.isSafeInteger(value.cooldownSeconds) || value.cooldownSeconds < 1 || value.cooldownSeconds > 604800) {
    throw new TypeError('Invalid rate-limit policy for ' + label + '.');
  }
  return Object.freeze({ limit: value.limit, windowSeconds: value.windowSeconds, cooldownSeconds: value.cooldownSeconds });
}

/**
 * Privacy-preserving, multi-dimension identity rate limiter.
 *
 * Raw email, account, IP and device values are normalized and HMACed before
 * leaving this process. The repository receives only a keyed digest and
 * bounded counters. The HMAC key must be a dedicated secret from a KMS or
 * secret manager; do not reuse the session, password or encryption key.
 */
export function createIdentityRateLimiter({
  repository,
  fingerprintKey,
  clock = () => Date.now(),
  policies = IDENTITY_RATE_LIMIT_POLICIES
} = {}) {
  requiredAdapter(repository);
  if (!(fingerprintKey instanceof Uint8Array) || fingerprintKey.byteLength < 32) {
    throw new TypeError('A dedicated rate-limit HMAC key of at least 256 bits is required.');
  }
  if (typeof clock !== 'function') throw new TypeError('Rate-limit clock must be a function.');
  if (!policies || typeof policies !== 'object') throw new TypeError('Rate-limit policies are required.');
  const key = Buffer.from(fingerprintKey);
  const configured = Object.create(null);
  for (const action of ACTIONS) {
    const policy = policies[action];
    if (!policy) throw new TypeError('Missing rate-limit action policy: ' + action);
    configured[action] = Object.freeze(Object.fromEntries(
      Object.entries(policy).map(([dimension, value]) => {
        if (!DIMENSIONS.has(dimension)) throw new TypeError('Unsupported rate-limit dimension.');
        return [dimension, normalizePolicy(value, action + '.' + dimension)];
      })
    ));
  }

  function fingerprint(action, dimension, value) {
    const normalized = normalizeDimension(value, dimension);
    return hmac(key, 'trtt-video-studio\0' + action + '\0' + dimension + '\0' + normalized);
  }

  async function consume({ action, ip, accountId, email, deviceId, key, requestId } = {}) {
    if (!ACTIONS.has(action)) throw new TypeError('Unsupported identity rate-limit action.');
    if (requestId !== undefined && (typeof requestId !== 'string' || !ID.test(requestId))) {
      throw new TypeError('Rate-limit request id is invalid.');
    }
    const now = Math.floor(safeEpoch(clock(), 'Clock value') / 1000);
    const dimensions = { ip, account: accountId, email, device: deviceId, key };
    const results = [];
    let retryAfterSeconds = 0;
    for (const [dimension, policy] of Object.entries(configured[action])) {
      const raw = dimensions[dimension];
      if (raw === undefined || raw === null) continue;
      const bucketHash = fingerprint(action, dimension, raw);
      const result = await repository.consumeBucket({
        bucketHash,
        action,
        dimension,
        limit: policy.limit,
        windowSeconds: policy.windowSeconds,
        cooldownSeconds: policy.cooldownSeconds,
        now
      });
      if (!result || typeof result.allowed !== 'boolean' ||
          !Number.isSafeInteger(result.retryAfterSeconds) || result.retryAfterSeconds < 0) {
        throw new Error('Rate-limit repository returned an invalid decision.');
      }
      results.push(Object.freeze({
        dimension,
        allowed: result.allowed,
        remaining: Number.isSafeInteger(result.remaining) && result.remaining >= 0 ? result.remaining : 0,
        retryAfterSeconds: result.retryAfterSeconds
      }));
      retryAfterSeconds = Math.max(retryAfterSeconds, result.retryAfterSeconds);
    }
    const allowed = results.every(result => result.allowed);
    return Object.freeze({
      allowed,
      action,
      retryAfterSeconds: allowed ? 0 : retryAfterSeconds,
      dimensions: Object.freeze(results)
    });
  }

  async function enforce(input) {
    const decision = await consume(input);
    if (!decision.allowed) {
      const error = new Error('Too many requests. Please try again later.');
      error.name = 'IdentityRateLimitError';
      error.code = 'RATE_LIMITED';
      error.status = 429;
      error.retryAfterSeconds = decision.retryAfterSeconds;
      throw error;
    }
    return decision;
  }

  return Object.freeze({ consume, enforce });
}

/**
 * Deterministic in-memory adapter for unit tests and local development only.
 * Production deployments must use the PostgreSQL implementation.
 */
export function createMemoryIdentityRateLimitRepository() {
  const buckets = new Map();
  return Object.freeze({
    async consumeBucket(input) {
      const key = input.bucketHash;
      if (typeof key !== 'string' || !HASH.test(key)) throw new TypeError('Bucket hash must be SHA-256 hex.');
      const { limit, windowSeconds, cooldownSeconds, now } = input;
      if (![limit, windowSeconds, cooldownSeconds, now].every(Number.isSafeInteger) ||
          limit < 1 || limit > 10000 || windowSeconds < 1 || windowSeconds > 86400 ||
          cooldownSeconds < 1 || cooldownSeconds > 604800 || now < 0) {
        throw new RangeError('Rate-limit counters are outside their permitted bounds.');
      }
      const current = buckets.get(key);
      const expired = !current || now >= current.windowStartedAt + windowSeconds;
      const windowStartedAt = expired ? now : current.windowStartedAt;
      const hits = expired ? 1 : current.hits + 1;
      const blockedUntil = expired
        ? (hits > limit ? now + cooldownSeconds : 0)
        : (hits > limit ? Math.max(current?.blockedUntil ?? 0, now + cooldownSeconds) : (current?.blockedUntil ?? 0));
      const allowed = hits <= limit && blockedUntil <= now;
      const next = Object.freeze({ windowStartedAt, hits, blockedUntil });
      buckets.set(key, next);
      return Object.freeze({
        allowed,
        remaining: Math.max(0, limit - hits),
        retryAfterSeconds: allowed ? 0 : Math.max(1, blockedUntil - now)
      });
    },
    async inspect(bucketHash) {
      const row = buckets.get(bucketHash);
      return row ? Object.freeze({ ...row }) : null;
    },
    async clear() { buckets.clear(); }
  });
}
