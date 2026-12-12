/**
 * Render retry and failure classification policy.
 *
 * Only known transient infrastructure faults are retried automatically.
 * Invalid media, entitlement failures, deterministic render errors and
 * security rejections are terminal. Error text is never persisted here.
 */
const TRANSIENT = new Set([
  "STORAGE_THROTTLED", "STORAGE_UNAVAILABLE", "DATABASE_UNAVAILABLE",
  "WORKER_LOST", "LEASE_EXPIRED", "ENCODER_TEMPORARY_FAILURE",
  "GPU_OUT_OF_MEMORY_RECOVERABLE", "NETWORK_TIMEOUT", "PROVIDER_5XX",
  "RATE_LIMITED"
]);
const TERMINAL = new Set([
  "INVALID_MEDIA", "MEDIA_INTEGRITY_MISMATCH", "MEDIA_SECURITY_REVIEW_REQUIRED",
  "MALWARE_DETECTED", "UNSUPPORTED_CODEC", "INVALID_TIMELINE",
  "PLAN_NOT_ENTITLED", "QUOTA_EXCEEDED", "PROJECT_NOT_FOUND",
  "INVALID_RENDER_SETTINGS", "OUTPUT_VALIDATION_FAILED"
]);
export class RenderRetryPolicyError extends Error {
  constructor(message, code = "RENDER_RETRY_POLICY_ERROR") { super(message); this.name = "RenderRetryPolicyError"; this.code = code; }
}
function safeCode(value) {
  if (typeof value !== "string" || !/^[A-Z0-9_]{2,64}$/.test(value)) return "UNKNOWN_FAILURE";
  return value;
}
function integer(value, label, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(label + " is invalid.");
  return value;
}
export function createRenderRetryPolicy({
  maxAttempts = 5, baseDelayMs = 1000, maxDelayMs = 300000,
  jitterRatio = 0.2, random = Math.random, retryAfterMaxMs = 900000
} = {}) {
  integer(maxAttempts, "Maximum attempts", 1, 20);
  integer(baseDelayMs, "Base retry delay", 100, 60000);
  integer(maxDelayMs, "Maximum retry delay", baseDelayMs, 3600000);
  integer(retryAfterMaxMs, "Retry-After maximum", 1000, 3600000);
  if (!Number.isFinite(jitterRatio) || jitterRatio < 0 || jitterRatio > 0.5) throw new RangeError("Jitter ratio must be between zero and one half.");
  if (typeof random !== "function") throw new TypeError("random must be a function.");
  function classify(error) {
    const code = safeCode(error?.code);
    if (TERMINAL.has(code)) return Object.freeze({ code, category: "terminal", retryable: false });
    if (TRANSIENT.has(code)) return Object.freeze({ code, category: "transient", retryable: true });
    if (code === "UNKNOWN_FAILURE") return Object.freeze({ code, category: "unknown", retryable: false });
    return Object.freeze({ code, category: "unclassified", retryable: false });
  }
  function delay(attempt, retryAfterMs) {
    integer(attempt, "Attempt number", 1, maxAttempts);
    const exponential = Math.min(maxDelayMs, baseDelayMs * (2 ** (attempt - 1)));
    const boundedRetryAfter = retryAfterMs == null ? 0 : integer(retryAfterMs, "Retry-After", 0, retryAfterMaxMs);
    const raw = Math.max(exponential, boundedRetryAfter);
    const jitter = Math.min(1, Math.max(0, Number(random()) || 0));
    const factor = 1 - jitterRatio + jitter * jitterRatio * 2;
    return Math.min(retryAfterMaxMs, Math.max(0, Math.round(raw * factor)));
  }
  function decide({ error, attempt, retryAfterMs } = {}) {
    integer(attempt, "Attempt number", 1, 1000);
    const result = classify(error);
    const retry = result.retryable && attempt < maxAttempts;
    return Object.freeze({
      ...result, attempt, maxAttempts, retry,
      terminal: !retry,
      nextDelayMs: retry ? delay(attempt, retryAfterMs) : null,
      exhausted: result.retryable && attempt >= maxAttempts
    });
  }
  return Object.freeze({ classify, delay, decide, maxAttempts });
}
