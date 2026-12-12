import { createIdentityRateLimiter } from './identity-rate-limit.mjs';
import { createPostgresIdentityRateLimitRepository } from './postgres-identity-rate-limit-repository.mjs';
import { createIdentityAuditLog } from './identity-audit-log.mjs';
import { createPostgresIdentityAuditRepository } from './postgres-identity-audit-repository.mjs';
import { createIdentitySecurityEvents } from './identity-security-events.mjs';
import { createIdentityCredentialPolicy } from './identity-credential-policy.mjs';
import { createIdentityPrincipalResolver } from './identity-principal.mjs';
import { createIdentitySessionManager } from './identity-session-manager.mjs';
import { createPostgresIdentitySessionInventoryRepository } from './postgres-identity-session-inventory.mjs';
import { createPostgresIdentityAtomicLifecycle } from './postgres-identity-atomic-lifecycle.mjs';

function requireKey(value, label) {
  if (!(value instanceof Uint8Array) || value.byteLength < 32) {
    throw new TypeError(label + ' must contain at least 256 bits.');
  }
  return Buffer.from(value);
}

function sameKey(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
  return difference === 0;
}

/**
 * Production composition root for the T14 security adapters.
 *
 * The caller supplies a PostgreSQL pool, the current account repository,
 * dedicated HMAC keys and a local compromised-password corpus adapter.
 * This module wires the components; it does not provision infrastructure,
 * create secrets, run migrations or connect a password/email provider.
 */
export function createVideoStudioIdentitySecurityBundle({
  pool,
  accounts,
  authenticate,
  identityIssuer,
  rateLimitKey,
  auditFingerprintKey,
  compromisedPasswordChecker,
  clock = () => Date.now(),
  requireCompromisedCheck = true
} = {}) {
  if (!pool || typeof pool.query !== 'function' || typeof pool.connect !== 'function') {
    throw new TypeError('A PostgreSQL pool with query() and connect() is required.');
  }
  if (!accounts || typeof accounts.findAccountById !== 'function') {
    throw new TypeError('The account repository must implement findAccountById().');
  }
  if (typeof authenticate !== 'function') throw new TypeError('An opaque-session authenticate(token) adapter is required.');
  if (typeof identityIssuer !== 'string' || !identityIssuer.startsWith('https://') || identityIssuer.length > 512) {
    throw new TypeError('A pinned HTTPS identity issuer is required.');
  }
  if (typeof clock !== 'function') throw new TypeError('Identity security clock must be a function.');
  const rateKey = requireKey(rateLimitKey, 'Rate-limit HMAC key');
  const auditKey = requireKey(auditFingerprintKey, 'Audit fingerprint HMAC key');
  if (sameKey(rateKey, auditKey)) {
    throw new TypeError('Rate-limit and audit pseudonymization keys must be distinct.');
  }

  const rateLimitRepository = createPostgresIdentityRateLimitRepository({ pool });
  const auditRepository = createPostgresIdentityAuditRepository({ pool });
  const sessionRepository = createPostgresIdentitySessionInventoryRepository({ pool });
  const atomicLifecycle = createPostgresIdentityAtomicLifecycle({ pool });
  const rawRateLimiter = createIdentityRateLimiter({
    repository: rateLimitRepository,
    fingerprintKey: rateKey,
    clock
  });
  const auditLog = createIdentityAuditLog({
    repository: auditRepository,
    fingerprintKey: auditKey,
    clock
  });
  const securityEvents = createIdentitySecurityEvents({
    rateLimiter: rawRateLimiter,
    auditLog,
    issuer: identityIssuer
  });
  const credentialPolicy = createIdentityCredentialPolicy({
    compromisedPasswordChecker,
    requireCompromisedCheck
  });
  const principalResolver = createIdentityPrincipalResolver({
    authenticate,
    accounts,
    identityIssuer
  });
  const sessionManager = createIdentitySessionManager({
    repository: sessionRepository,
    clock
  });

  return Object.freeze({
    rateLimitRepository,
    auditRepository,
    sessionRepository,
    atomicLifecycle,
    rawRateLimiter,
    rateLimiter: securityEvents,
    auditLog,
    securityEvents,
    credentialPolicy,
    principalResolver,
    sessionManager
  });
}
