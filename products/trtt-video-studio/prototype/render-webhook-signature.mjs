/**
 * Versioned render webhook signatures.
 *
 * Uses HMAC-SHA256 over timestamp + "." + exact UTF-8 body. Secrets are
 * injected from a secret manager by the caller and never returned.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
const MAX_BODY_BYTES = 256 * 1024;
const MAX_SKEW_SECONDS = 300;
function secret(value) {
  if (typeof value !== "string" || Buffer.byteLength(value, "utf8") < 32 || Buffer.byteLength(value, "utf8") > 4096) {
    throw new TypeError("Webhook signing secret must contain 32 to 4096 bytes.");
  }
  return value;
}
function body(value) {
  if (typeof value !== "string" && !Buffer.isBuffer(value)) throw new TypeError("Webhook body must be a string or Buffer.");
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value, "utf8");
  if (bytes.length > MAX_BODY_BYTES) throw new RangeError("Webhook body exceeds 256 KiB.");
  return bytes;
}
function timestamp(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new TypeError("Webhook timestamp must be a non-negative Unix second.");
  return value;
}
function mac(key, stamp, payload) {
  return createHmac("sha256", key).update(String(stamp)).update(".").update(payload).digest("hex");
}
export function signRenderWebhook({ secret: key, timestamp: stamp, body: payload }) {
  const keyBytes = secret(key);
  const ts = timestamp(stamp);
  const bytes = body(payload);
  const signature = mac(keyBytes, ts, bytes);
  return Object.freeze({
    header: "t=" + ts + ",v1=" + signature,
    timestamp: ts,
    signature: "v1=" + signature
  });
}
export function verifyRenderWebhook({ secret: key, header, body: payload, nowSeconds = Math.floor(Date.now() / 1000), toleranceSeconds = MAX_SKEW_SECONDS }) {
  const keyBytes = secret(key);
  const bytes = body(payload);
  const now = timestamp(nowSeconds);
  if (!Number.isSafeInteger(toleranceSeconds) || toleranceSeconds < 0 || toleranceSeconds > 3600) throw new RangeError("Webhook timestamp tolerance is invalid.");
  if (typeof header !== "string" || header.length > 256) return Object.freeze({ valid: false, reason: "MALFORMED_HEADER" });
  const match = /^t=(0|[1-9][0-9]{0,15}),v1=([a-f0-9]{64})$/.exec(header);
  if (!match) return Object.freeze({ valid: false, reason: "MALFORMED_HEADER" });
  const ts = Number(match[1]);
  if (!Number.isSafeInteger(ts) || Math.abs(now - ts) > toleranceSeconds) return Object.freeze({ valid: false, reason: "TIMESTAMP_OUT_OF_RANGE" });
  const expected = Buffer.from(mac(keyBytes, ts, bytes), "hex");
  const actual = Buffer.from(match[2], "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return Object.freeze({ valid: false, reason: "SIGNATURE_MISMATCH" });
  return Object.freeze({ valid: true, timestamp: ts, reason: null });
}
