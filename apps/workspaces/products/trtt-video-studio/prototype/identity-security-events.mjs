const ACTIONS = new Set([
  'register', 'login', 'verify_email', 'password_reset_request',
  'password_reset_complete', 'password_change', 'account_deactivate'
]);

function requireAdapter(value, method, label) {
  if (!value || typeof value[method] !== 'function') throw new TypeError(label + ' adapter is incomplete.');
  return value;
}

function safeCode(value) {
  if (typeof value !== 'string' || !/^[A-Z0-9_]{1,64}$/.test(value)) return 'UNSPECIFIED';
  return value;
}

function safeRequestId(value) {
  if (value == null) return null;
  if (typeof value !== 'string' || !/^[A-Za-z0-9._:-]{1,128}$/.test(value)) {
    throw new TypeError('Security event request id is invalid.');
  }
  return value;
}

/**
 * Coordinates identity rate-limit decisions and privacy-preserving audit
 * events. It does not own authentication credentials or account state.
 */
export function createIdentitySecurityEvents({ rateLimiter, auditLog, issuer } = {}) {
  requireAdapter(rateLimiter, 'consume', 'Identity rate limiter');
  requireAdapter(auditLog, 'record', 'Identity audit log');
  if (typeof issuer !== 'string' || !issuer.startsWith('https://') || issuer.length > 512) {
    throw new TypeError('Security event issuer must be a configured HTTPS issuer.');
  }

  async function consume(input = {}) {
    if (!ACTIONS.has(input.action)) throw new TypeError('Unsupported identity security action.');
    const requestId = safeRequestId(input.requestId);
    const decision = await rateLimiter.consume(input);
    if (!decision || typeof decision.allowed !== 'boolean') throw new Error('Rate limiter returned an invalid decision.');
    if (!decision.allowed) {
      await auditLog.record({
        eventType: 'rate_limit_triggered',
        outcome: 'denied',
        issuer,
        subject: typeof input.accountId === 'string' ? input.accountId : 'anonymous',
        accountId: typeof input.accountId === 'string' ? input.accountId : null,
        requestId,
        ip: input.ip ?? null,
        userAgent: input.userAgent ?? null,
        metadata: {
          reasonCode: 'RATE_LIMITED',
          policyId: input.action.toUpperCase()
        }
      });
    }
    return decision;
  }

  async function guardAttempt(input = {}) {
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

  async function recordLogin({ success, accountId, requestId, ip, userAgent, failureCode } = {}) {
    if (typeof success !== 'boolean') throw new TypeError('Login outcome must be boolean.');
    const subject = accountId == null ? 'anonymous' : accountId;
    return auditLog.record({
      eventType: success ? 'login_succeeded' : 'login_failed',
      outcome: success ? 'success' : 'failure',
      issuer,
      subject,
      accountId: accountId ?? null,
      requestId: safeRequestId(requestId),
      ip: ip ?? null,
      userAgent: userAgent ?? null,
      metadata: success ? { authMethod: 'PASSWORD' } : { failureCode: safeCode(failureCode) }
    });
  }

  async function recordPasswordChange({ accountId, requestId, ip, userAgent } = {}) {
    if (typeof accountId !== 'string' || !accountId) throw new TypeError('Account id is required for password-change audit.');
    return auditLog.record({
      eventType: 'password_changed',
      outcome: 'success',
      issuer,
      subject: accountId,
      accountId,
      requestId: safeRequestId(requestId),
      ip: ip ?? null,
      userAgent: userAgent ?? null,
      metadata: { authMethod: 'PASSWORD' }
    });
  }

  async function recordSessionRevocation({ accountId, requestId, count = 1, all = false } = {}) {
    if (typeof accountId !== 'string' || !accountId) throw new TypeError('Account id is required for session audit.');
    if (!Number.isSafeInteger(count) || count < 0 || count > 10000) throw new RangeError('Session count is invalid.');
    return auditLog.record({
      eventType: all ? 'sessions_revoked_all' : 'session_revoked',
      outcome: 'success',
      issuer,
      subject: accountId,
      accountId,
      requestId: safeRequestId(requestId),
      metadata: { sessionCount: count }
    });
  }

  return Object.freeze({ consume, guardAttempt, recordLogin, recordPasswordChange, recordSessionRevocation });
}
