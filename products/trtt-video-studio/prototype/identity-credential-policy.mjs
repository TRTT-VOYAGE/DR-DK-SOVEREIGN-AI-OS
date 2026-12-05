const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 1024;
const MAX_COMPROMISED_CHECK_MS = 5000;

function validatePasswordShape(password, { minLength, maxLength }) {
  if (typeof password !== 'string') return ['PASSWORD_REQUIRED'];
  if (password.length < minLength) return ['PASSWORD_TOO_SHORT'];
  if (password.length > maxLength) return ['PASSWORD_TOO_LONG'];
  if (password.includes('\0')) return ['PASSWORD_INVALID_CHARACTER'];
  return [];
}

function validateConfig(config) {
  const minLength = config.minLength ?? MIN_PASSWORD_LENGTH;
  const maxLength = config.maxLength ?? MAX_PASSWORD_LENGTH;
  if (!Number.isSafeInteger(minLength) || minLength < 8 || minLength > 128 ||
      !Number.isSafeInteger(maxLength) || maxLength < minLength || maxLength > 4096) {
    throw new RangeError('Password length policy is invalid.');
  }
  const timeoutMs = config.compromisedCheckTimeoutMs ?? MAX_COMPROMISED_CHECK_MS;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 30000) {
    throw new RangeError('Compromised-password check timeout is invalid.');
  }
  return { minLength, maxLength, timeoutMs };
}

function timeoutSignal(timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('Credential check timed out.')), timeoutMs);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

/**
 * Credential policy adapter. It follows a length-first passphrase policy and
 * optionally checks a local/privacy-preserving compromised-password corpus.
 * The checker must not transmit raw passwords to a third party.
 */
export function createIdentityCredentialPolicy({
  compromisedPasswordChecker,
  minLength = MIN_PASSWORD_LENGTH,
  maxLength = MAX_PASSWORD_LENGTH,
  compromisedCheckTimeoutMs = MAX_COMPROMISED_CHECK_MS,
  requireCompromisedCheck = true
} = {}) {
  const config = validateConfig({ minLength, maxLength, compromisedCheckTimeoutMs });
  if (requireCompromisedCheck && (!compromisedPasswordChecker ||
      typeof compromisedPasswordChecker.isCompromised !== 'function')) {
    throw new TypeError('A local compromised-password checker is required by this policy.');
  }
  if (compromisedPasswordChecker && typeof compromisedPasswordChecker.isCompromised !== 'function') {
    throw new TypeError('Compromised-password checker is invalid.');
  }
  if (typeof requireCompromisedCheck !== 'boolean') throw new TypeError('requireCompromisedCheck must be boolean.');

  async function evaluate(password) {
    const issues = validatePasswordShape(password, config);
    if (issues.length) return Object.freeze({ accepted: false, issues: Object.freeze(issues) });
    if (!compromisedPasswordChecker) {
      return Object.freeze({
        accepted: !requireCompromisedCheck,
        issues: Object.freeze(requireCompromisedCheck ? ['COMPROMISED_CHECK_UNAVAILABLE'] : [])
      });
    }
    const timer = timeoutSignal(config.timeoutMs);
    try {
      const timedOut = new Promise((_, reject) => {
        timer.signal.addEventListener('abort', () => reject(new Error('Credential check timed out.')), { once: true });
      });
      const compromised = await Promise.race([
        Promise.resolve().then(() => compromisedPasswordChecker.isCompromised(password, { signal: timer.signal })),
        timedOut
      ]);
      if (typeof compromised !== 'boolean') throw new Error('Compromised-password checker returned an invalid result.');
      return Object.freeze({
        accepted: !compromised,
        issues: Object.freeze(compromised ? ['PASSWORD_COMPROMISED'] : [])
      });
    } catch (error) {
      if (requireCompromisedCheck) {
        return Object.freeze({
          accepted: false,
          issues: Object.freeze([timer.signal.aborted ? 'COMPROMISED_CHECK_TIMEOUT' : 'COMPROMISED_CHECK_UNAVAILABLE'])
        });
      }
      return Object.freeze({ accepted: true, issues: Object.freeze([]) });
    } finally {
      timer.clear();
    }
  }

  async function assertAcceptable(password) {
    const result = await evaluate(password);
    if (!result.accepted) {
      const error = new Error('Password does not meet the configured security policy.');
      error.name = 'IdentityCredentialPolicyError';
      error.code = result.issues[0];
      error.issues = result.issues;
      throw error;
    }
    return true;
  }

  return Object.freeze({ evaluate, assertAcceptable });
}
