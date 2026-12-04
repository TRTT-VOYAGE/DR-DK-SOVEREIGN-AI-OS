import test from "node:test";
import assert from "node:assert/strict";
import { createRenderRetryPolicy } from "../prototype/render-retry-policy.mjs";
test("classifies known infrastructure failures as transient", () => {
  const policy = createRenderRetryPolicy();
  for (const code of ["STORAGE_THROTTLED", "STORAGE_UNAVAILABLE", "DATABASE_UNAVAILABLE", "WORKER_LOST", "LEASE_EXPIRED", "ENCODER_TEMPORARY_FAILURE", "GPU_OUT_OF_MEMORY_RECOVERABLE", "NETWORK_TIMEOUT", "PROVIDER_5XX", "RATE_LIMITED"]) {
    assert.equal(policy.classify({ code }).retryable, true, code);
  }
});
test("classifies invalid media, policy and security failures as terminal", () => {
  const policy = createRenderRetryPolicy();
  for (const code of ["INVALID_MEDIA", "MEDIA_INTEGRITY_MISMATCH", "MEDIA_SECURITY_REVIEW_REQUIRED", "MALWARE_DETECTED", "UNSUPPORTED_CODEC", "INVALID_TIMELINE", "PLAN_NOT_ENTITLED", "QUOTA_EXCEEDED", "PROJECT_NOT_FOUND", "INVALID_RENDER_SETTINGS", "OUTPUT_VALIDATION_FAILED"]) {
    assert.equal(policy.classify({ code }).retryable, false, code);
  }
});
test("unknown and malformed error codes fail closed without retry", () => {
  const policy = createRenderRetryPolicy();
  assert.equal(policy.classify(new Error("network failure")).retryable, false);
  assert.equal(policy.classify({ code: "untrusted-code" }).code, "UNKNOWN_FAILURE");
});
test("exponential retry delay grows and caps at configured maximum", () => {
  const policy = createRenderRetryPolicy({ baseDelayMs: 1000, maxDelayMs: 4000, jitterRatio: 0.2, random: () => 0 });
  assert.equal(policy.delay(1), 800);
  assert.equal(policy.delay(2), 1600);
  assert.equal(policy.delay(3), 3200);
  assert.equal(policy.delay(4), 3200);
  assert.equal(policy.delay(5), 3200);
});
test("Retry-After is respected but bounded", () => {
  const policy = createRenderRetryPolicy({ baseDelayMs: 1000, maxDelayMs: 5000, retryAfterMaxMs: 10000, jitterRatio: 0.2, random: () => 0 });
  assert.equal(policy.delay(1, 7000), 5600);
  assert.equal(policy.delay(1, 10000), 8000);
});
test("jitter is bounded and deterministic when random is injected", () => {
  const low = createRenderRetryPolicy({ baseDelayMs: 1000, jitterRatio: 0.2, random: () => 0 });
  const high = createRenderRetryPolicy({ baseDelayMs: 1000, jitterRatio: 0.2, random: () => 1 });
  assert.equal(low.delay(1), 800);
  assert.equal(high.delay(1), 1200);
});
test("retry decision stops at max attempts", () => {
  const policy = createRenderRetryPolicy({ maxAttempts: 3, jitterRatio: 0, random: () => 0 });
  assert.equal(policy.decide({ error: { code: "WORKER_LOST" }, attempt: 1 }).retry, true);
  assert.equal(policy.decide({ error: { code: "WORKER_LOST" }, attempt: 2 }).retry, true);
  const exhausted = policy.decide({ error: { code: "WORKER_LOST" }, attempt: 3 });
  assert.equal(exhausted.retry, false);
  assert.equal(exhausted.exhausted, true);
});
test("terminal failures never retry even on first attempt", () => {
  const policy = createRenderRetryPolicy();
  const result = policy.decide({ error: { code: "MALWARE_DETECTED" }, attempt: 1 });
  assert.equal(result.terminal, true);
  assert.equal(result.nextDelayMs, null);
});
test("transient failure decision includes safe delay and classification", () => {
  const policy = createRenderRetryPolicy({ jitterRatio: 0.2, random: () => 0 });
  const result = policy.decide({ error: { code: "STORAGE_THROTTLED" }, attempt: 2 });
  assert.equal(result.category, "transient");
  assert.equal(result.retry, true);
  assert.equal(result.nextDelayMs, 1600);
});
test("policy validates attempt counts, timing and jitter", () => {
  assert.throws(() => createRenderRetryPolicy({ maxAttempts: 0 }));
  assert.throws(() => createRenderRetryPolicy({ baseDelayMs: 1 }));
  assert.throws(() => createRenderRetryPolicy({ maxDelayMs: 1 }));
  assert.throws(() => createRenderRetryPolicy({ jitterRatio: 0.9 }));
  const policy = createRenderRetryPolicy();
  assert.throws(() => policy.delay(0));
  assert.throws(() => policy.delay(21));
  assert.throws(() => policy.decide({ attempt: 0 }));
});
