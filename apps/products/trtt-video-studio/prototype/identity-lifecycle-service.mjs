import { createHash, randomBytes } from 'node:crypto';

const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const EMAIL_MAX = 254;
const PASSWORD_MIN = 12;
const PASSWORD_MAX = 1024;
const CHALLENGE_TTL_SECONDS = Object.freeze({ verification: 24 * 60 * 60, password_reset: 30 * 60 });
const ACCOUNT_STATES = new Set(['pending_verification', 'active', 'suspended', 'deactivated']);

export class IdentityError extends Error {
  constructor(message, code, status = 400) {
    super(message);
    this.name = 'IdentityError';
    this.code = code;
    this.status = status;
  }
}

function requiredAdapter(value, methods, label) {
  if (!value || methods.some(method => typeof value[method] !== 'function')) {
    throw new TypeError(label + ' adapter is incomplete.');
  }
  return value;
}

function safeEpoch(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(label + ' must be a non-negative safe integer.');
  }
  return value;
}

function normalizeEmail(value) {
  if (typeof value !== 'string' || value.length > EMAIL_MAX || value.trim() !== value) {
    throw new IdentityError('A valid email address is required.', 'INVALID_EMAIL');
  }
  const normalized = value.normalize('NFKC').toLowerCase();
  const at = normalized.lastIndexOf('@');
  if (at < 1 || at === normalized.length - 1 || /\s/.test(normalized)) {
    throw new IdentityError('A valid email address is required.', 'INVALID_EMAIL');
  }
  const local = normalized.slice(0, at);
  const domain = normalized.slice(at + 1);
  if (local.length > 64 || domain.length > 253 || !domain.includes('.') ||
      !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) ||
      !/^[a-z0-9.-]+$/.test(domain) || domain.startsWith('.') || domain.endsWith('.') ||
      domain.includes('..')) {
    throw new IdentityError('A valid email address is required.', 'INVALID_EMAIL');
  }
  return normalized;
}

function validatePassword(value) {
  if (typeof value !== 'string' || value.length < PASSWORD_MIN || value.length > PASSWORD_MAX) {
    throw new IdentityError(
      'Password must contain between 12 and 1024 characters.',
      'INVALID_PASSWORD'
    );
  }
  if (value.includes('\0')) throw new IdentityError('Password contains an invalid character.', 'INVALID_PASSWORD');
  return value;
}

function hashToken(token) {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

function issueToken(random) {
  const bytes = random(TOKEN_BYTES);
  if (!bytes || bytes.length !== TOKEN_BYTES) {
    throw new Error('Secure random source returned an invalid challenge token.');
  }
  return bytes.toString('base64url');
}

function publicAccount(account) {
  return Object.freeze({
    id: account.id,
    email: account.email,
    emailVerifiedAt: account.emailVerifiedAt ?? null,
    status: account.status,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt ?? account.createdAt
  });
}

function assertAccount(account) {
  if (!account || typeof account.id !== 'string' || !account.id ||
      typeof account.email !== 'string' || !ACCOUNT_STATES.has(account.status)) {
    throw new Error('Identity repository returned a malformed account.');
  }
  return account;
}

function genericResetResult() {
  return Object.freeze({ accepted: true });
}

/**
 * Account lifecycle orchestration for a production identity provider adapter.
 *
 * Password hashing, durable account storage, atomic one-time challenge
 * consumption, rate limiting, email delivery and opaque sessions are injected.
 * This module intentionally does not implement password cryptography, send
 * email itself, trust browser-supplied account IDs, or persist raw tokens.
 *
 * Required repository contracts:
 * - accounts: createAccount, findAccountByEmail, findAccountById,
 *   updatePasswordHash, markEmailVerified, setAccountStatus, touchLogin
 * - challenges: insertChallenge, consumeChallenge
 * - passwordHasher: hash, verify
 * - sessions: create, revoke
 * - rateLimiter: consume
 * - mailer: sendVerification, sendPasswordReset
 *
 * consumeChallenge must be atomic and single-use in the durable adapter.
 */
export function createIdentityLifecycleService({
  accounts,
  challenges,
  passwordHasher,
  sessions,
  rateLimiter,
  mailer,
  atomicLifecycle,
  clock = () => Date.now(),
  random = randomBytes,
  issuer,
  dummyPasswordHash,
  verificationTtlSeconds = CHALLENGE_TTL_SECONDS.verification,
  resetTtlSeconds = CHALLENGE_TTL_SECONDS.password_reset
} = {}) {
  requiredAdapter(accounts, [
    'createAccount', 'findAccountByEmail', 'findAccountById',
    'updatePasswordHash', 'markEmailVerified', 'setAccountStatus', 'touchLogin'
  ], 'Account repository');
  requiredAdapter(challenges, ['insertChallenge', 'consumeChallenge'], 'Challenge repository');
  requiredAdapter(passwordHasher, ['hash', 'verify'], 'Password hasher');
  requiredAdapter(sessions, ['create', 'revoke'], 'Session service');
  requiredAdapter(rateLimiter, ['consume'], 'Rate limiter');
  requiredAdapter(mailer, ['sendVerification', 'sendPasswordReset'], 'Identity mailer');
  if (atomicLifecycle) requiredAdapter(atomicLifecycle, [
    'verifyEmailChallenge', 'completePasswordReset',
    'changePasswordAndRevokeSessions', 'deactivateAccountAndRevokeSessions'
  ], 'Atomic identity lifecycle');

  if (typeof issuer !== 'string' || !issuer.startsWith('https://') || issuer.length > 512) {
    throw new TypeError('A configured HTTPS identity issuer is required.');
  }
  if (typeof dummyPasswordHash !== 'string' || dummyPasswordHash.length < 16) {
    throw new TypeError('A precomputed dummy password hash is required for login timing equalization.');
  }
  if (typeof clock !== 'function' || typeof random !== 'function') {
    throw new TypeError('Clock and secure random adapters must be functions.');
  }
  for (const [value, label, maximum] of [
    [verificationTtlSeconds, 'Verification TTL', 7 * 86400],
    [resetTtlSeconds, 'Password reset TTL', 60 * 60]
  ]) {
    if (!Number.isSafeInteger(value) || value < 60 || value > maximum) {
      throw new RangeError(label + ' is outside its permitted range.');
    }
  }

  function nowSeconds() {
    return Math.floor(safeEpoch(clock(), 'Clock value') / 1000);
  }

  async function rateLimit(action, key) {
    const result = await rateLimiter.consume({ action, key, now: nowSeconds() });
    if (result !== true && result?.allowed !== true) {
      throw new IdentityError('Too many attempts. Try again later.', 'RATE_LIMITED', 429);
    }
  }

  async function createChallenge(account, purpose, ttlSeconds) {
    const token = issueToken(random);
    const createdAt = nowSeconds();
    const expiresAt = createdAt + ttlSeconds;
    await challenges.insertChallenge({
      accountId: account.id,
      purpose,
      tokenHash: hashToken(token),
      createdAt,
      expiresAt,
      consumedAt: null
    });
    return Object.freeze({ token, expiresAt });
  }

  async function register({ email, password, requestKey } = {}) {
    const normalizedEmail = normalizeEmail(email);
    const validPassword = validatePassword(password);
    await rateLimit('register', requestKey ?? normalizedEmail);
    const existing = await accounts.findAccountByEmail({ email: normalizedEmail });
    if (existing) {
      // Avoid exposing whether an address is already registered.
      return Object.freeze({ accepted: true });
    }
    const passwordHash = await passwordHasher.hash(validPassword);
    const createdAt = nowSeconds();
    const account = assertAccount(await accounts.createAccount({
      email: normalizedEmail,
      passwordHash,
      status: 'pending_verification',
      emailVerifiedAt: null,
      createdAt,
      updatedAt: createdAt
    }));
    const challenge = await createChallenge(account, 'verification', verificationTtlSeconds);
    await mailer.sendVerification({
      account: publicAccount(account),
      token: challenge.token,
      expiresAt: challenge.expiresAt
    });
    return Object.freeze({ accepted: true });
  }

  async function login({ email, password, requestKey } = {}) {
    const normalizedEmail = normalizeEmail(email);
    if (typeof password !== 'string' || password.length > PASSWORD_MAX) {
      throw new IdentityError('Invalid email or password.', 'INVALID_CREDENTIALS', 401);
    }
    await rateLimit('login', requestKey ?? normalizedEmail);
    const account = await accounts.findAccountByEmail({ email: normalizedEmail });
    const candidateHash = account?.passwordHash ?? dummyPasswordHash;
    let passwordMatches = false;
    try {
      passwordMatches = await passwordHasher.verify(candidateHash, password);
    } catch {
      passwordMatches = false;
    }
    if (!account || !passwordMatches || account.status !== 'active' || !account.emailVerifiedAt) {
      throw new IdentityError('Invalid email or password.', 'INVALID_CREDENTIALS', 401);
    }
    const now = nowSeconds();
    await accounts.touchLogin({ accountId: account.id, lastLoginAt: now });
    const created = await sessions.create({ issuer, subject: account.id, metadata: { authMethod: 'password' } });
    if (!created || typeof created.token !== 'string' || !created.session) {
      throw new Error('Session service returned an invalid session.');
    }
    return Object.freeze({
      token: created.token,
      account: publicAccount({ ...account, lastLoginAt: now }),
      session: created.session
    });
  }

  async function verifyEmail({ token, requestKey } = {}) {
    if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) {
      throw new IdentityError('Verification link is invalid or expired.', 'INVALID_CHALLENGE', 400);
    }
    await rateLimit('verify_email', requestKey ?? hashToken(token));
    const now = nowSeconds();
    if (atomicLifecycle) {
      const updated = await atomicLifecycle.verifyEmailChallenge({ tokenHash: hashToken(token), verifiedAt: now });
      if (!updated) throw new IdentityError('Verification link is invalid or expired.', 'INVALID_CHALLENGE', 400);
      return Object.freeze({ verified: true, account: publicAccount(assertAccount(updated)) });
    }
    const challenge = await challenges.consumeChallenge({
      tokenHash: hashToken(token),
      purpose: 'verification',
      consumedAt: now,
      requireUnexpiredAt: now
    });
    if (!challenge || typeof challenge.accountId !== 'string') {
      throw new IdentityError('Verification link is invalid or expired.', 'INVALID_CHALLENGE', 400);
    }
    const account = assertAccount(await accounts.findAccountById({ accountId: challenge.accountId }));
    if (account.status !== 'pending_verification' && account.status !== 'active') {
      throw new IdentityError('Account cannot be verified in its current state.', 'ACCOUNT_STATE_INVALID', 409);
    }
    const updated = assertAccount(await accounts.markEmailVerified({
      accountId: account.id,
      verifiedAt: now,
      expectedStatus: 'pending_verification'
    }));
    return Object.freeze({ verified: true, account: publicAccount(updated) });
  }

  async function requestPasswordReset({ email, requestKey } = {}) {
    const normalizedEmail = normalizeEmail(email);
    await rateLimit('password_reset_request', requestKey ?? normalizedEmail);
    const account = await accounts.findAccountByEmail({ email: normalizedEmail });
    if (!account || account.status !== 'active' || !account.emailVerifiedAt) {
      return genericResetResult();
    }
    const challenge = await createChallenge(account, 'password_reset', resetTtlSeconds);
    await mailer.sendPasswordReset({
      account: publicAccount(account),
      token: challenge.token,
      expiresAt: challenge.expiresAt
    });
    return genericResetResult();
  }

  async function resetPassword({ token, newPassword, requestKey } = {}) {
    const validPassword = validatePassword(newPassword);
    if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) {
      throw new IdentityError('Password reset link is invalid or expired.', 'INVALID_CHALLENGE', 400);
    }
    await rateLimit('password_reset_complete', requestKey ?? hashToken(token));
    const now = nowSeconds();
    if (atomicLifecycle) {
      const passwordHash = await passwordHasher.hash(validPassword);
      const completed = await atomicLifecycle.completePasswordReset({
        tokenHash: hashToken(token), passwordHash, changedAt: now, issuer
      });
      if (!completed) throw new IdentityError('Password reset link is invalid or expired.', 'INVALID_CHALLENGE', 400);
      return Object.freeze({ changed: true });
    }
    const challenge = await challenges.consumeChallenge({
      tokenHash: hashToken(token),
      purpose: 'password_reset',
      consumedAt: now,
      requireUnexpiredAt: now
    });
    if (!challenge || typeof challenge.accountId !== 'string') {
      throw new IdentityError('Password reset link is invalid or expired.', 'INVALID_CHALLENGE', 400);
    }
    const account = assertAccount(await accounts.findAccountById({ accountId: challenge.accountId }));
    if (account.status !== 'active' || !account.emailVerifiedAt) {
      throw new IdentityError('Account cannot reset its password.', 'ACCOUNT_STATE_INVALID', 409);
    }
    const passwordHash = await passwordHasher.hash(validPassword);
    await accounts.updatePasswordHash({
      accountId: account.id,
      passwordHash,
      changedAt: now
    });
    // Revoking all existing sessions is the repository/session adapter's
    // responsibility; the service requires a subject-scoped revocation method
    // when it is available and fails closed if it reports an error.
    if (typeof sessions.revokeAllForSubject === 'function') {
      await sessions.revokeAllForSubject({ issuer, subject: account.id, revokedAt: now });
    }
    return Object.freeze({ changed: true });
  }

  async function changePassword({ accountId, currentPassword, newPassword, requestKey } = {}) {
    if (typeof accountId !== 'string' || !accountId) {
      throw new IdentityError('Authenticated account context is required.', 'UNAUTHENTICATED', 401);
    }
    const nextPassword = validatePassword(newPassword);
    if (typeof currentPassword !== 'string' || currentPassword.length > PASSWORD_MAX) {
      throw new IdentityError('Current password is incorrect.', 'INVALID_CREDENTIALS', 401);
    }
    await rateLimit('password_change', requestKey ?? accountId);
    const account = assertAccount(await accounts.findAccountById({ accountId }));
    if (account.status !== 'active' || !account.emailVerifiedAt) {
      throw new IdentityError('Account cannot change its password.', 'ACCOUNT_STATE_INVALID', 409);
    }
    let matches = false;
    try { matches = await passwordHasher.verify(account.passwordHash, currentPassword); }
    catch { matches = false; }
    if (!matches) throw new IdentityError('Current password is incorrect.', 'INVALID_CREDENTIALS', 401);
    const passwordHash = await passwordHasher.hash(nextPassword);
    const now = nowSeconds();
    if (atomicLifecycle) {
      await atomicLifecycle.changePasswordAndRevokeSessions({
        accountId, expectedPasswordHash: account.passwordHash,
        passwordHash, changedAt: now, issuer
      });
      return Object.freeze({ changed: true });
    }
    await accounts.updatePasswordHash({ accountId, passwordHash, changedAt: now });
    if (typeof sessions.revokeAllForSubject === 'function') {
      await sessions.revokeAllForSubject({ issuer, subject: accountId, revokedAt: now });
    }
    return Object.freeze({ changed: true });
  }

  async function deactivateAccount({ accountId, currentPassword, requestKey } = {}) {
    if (typeof accountId !== 'string' || !accountId) {
      throw new IdentityError('Authenticated account context is required.', 'UNAUTHENTICATED', 401);
    }
    if (typeof currentPassword !== 'string' || currentPassword.length > PASSWORD_MAX) {
      throw new IdentityError('Current password is incorrect.', 'INVALID_CREDENTIALS', 401);
    }
    await rateLimit('account_deactivate', requestKey ?? accountId);
    const account = assertAccount(await accounts.findAccountById({ accountId }));
    if (account.status !== 'active') {
      throw new IdentityError('Account is not active.', 'ACCOUNT_STATE_INVALID', 409);
    }
    let matches = false;
    try { matches = await passwordHasher.verify(account.passwordHash, currentPassword); }
    catch { matches = false; }
    if (!matches) throw new IdentityError('Current password is incorrect.', 'INVALID_CREDENTIALS', 401);
    const now = nowSeconds();
    if (atomicLifecycle) {
      const updated = await atomicLifecycle.deactivateAccountAndRevokeSessions({ accountId, changedAt: now, issuer });
      if (!updated) throw new IdentityError('Account is not active.', 'ACCOUNT_STATE_INVALID', 409);
      return Object.freeze({ deactivated: true, account: publicAccount(assertAccount(updated)) });
    }
    const updated = assertAccount(await accounts.setAccountStatus({
      accountId,
      status: 'deactivated',
      changedAt: now,
      expectedStatus: 'active'
    }));
    if (typeof sessions.revokeAllForSubject === 'function') {
      await sessions.revokeAllForSubject({ issuer, subject: accountId, revokedAt: now });
    }
    return Object.freeze({ deactivated: true, account: publicAccount(updated) });
  }

  async function logout({ token } = {}) {
    if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return Object.freeze({ revoked: false });
    return Object.freeze({ revoked: await sessions.revoke(token) === true });
  }

  return Object.freeze({
    register,
    login,
    verifyEmail,
    requestPasswordReset,
    resetPassword,
    changePassword,
    deactivateAccount,
    logout
  });
}
