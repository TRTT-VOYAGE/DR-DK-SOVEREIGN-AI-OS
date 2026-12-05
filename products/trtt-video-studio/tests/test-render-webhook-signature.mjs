import test from "node:test";
import assert from "node:assert/strict";
import { signRenderWebhook, verifyRenderWebhook } from "../prototype/render-webhook-signature.mjs";
const secret = "s".repeat(32);
test("signs exact UTF-8 payload with timestamped versioned HMAC", () => {
  const signed = signRenderWebhook({ secret, timestamp: 1800000000, body: '{"id":"evt-1"}' });
  assert.match(signed.header, /^t=1800000000,v1=[a-f0-9]{64}$/);
  assert.equal(signed.signature, "v1=" + signed.header.split("v1=")[1]);
});
test("verifies correct signature inside timestamp tolerance", () => {
  const body = '{"event":"render.completed"}';
  const signed = signRenderWebhook({ secret, timestamp: 1800000000, body });
  assert.equal(verifyRenderWebhook({ secret, header: signed.header, body, nowSeconds: 1800000001 }).valid, true);
});
test("rejects changed body, wrong secret and modified signature", () => {
  const signed = signRenderWebhook({ secret, timestamp: 1800000000, body: "payload" });
  assert.equal(verifyRenderWebhook({ secret, header: signed.header, body: "changed", nowSeconds: 1800000000 }).reason, "SIGNATURE_MISMATCH");
  assert.equal(verifyRenderWebhook({ secret: "x".repeat(32), header: signed.header, body: "payload", nowSeconds: 1800000000 }).valid, false);
  assert.equal(verifyRenderWebhook({ secret, header: signed.header.slice(0, -1) + "0", body: "payload", nowSeconds: 1800000000 }).valid, false);
});
test("rejects stale and future timestamps outside configured skew", () => {
  const signed = signRenderWebhook({ secret, timestamp: 1800000000, body: "x" });
  assert.equal(verifyRenderWebhook({ secret, header: signed.header, body: "x", nowSeconds: 1800001000 }).reason, "TIMESTAMP_OUT_OF_RANGE");
  assert.equal(verifyRenderWebhook({ secret, header: signed.header, body: "x", nowSeconds: 1799999000 }).reason, "TIMESTAMP_OUT_OF_RANGE");
});
test("rejects malformed headers and timestamps", () => {
  for (const header of ["", "t=1,v1=bad", "t=01,v1=" + "a".repeat(64), "t=-1,v1=" + "a".repeat(64), "x".repeat(257)]) {
    assert.equal(verifyRenderWebhook({ secret, header, body: "x", nowSeconds: 1 }).valid, false);
  }
  assert.throws(() => signRenderWebhook({ secret, timestamp: -1, body: "x" }));
});
test("enforces minimum secret length and maximum body size", () => {
  assert.throws(() => signRenderWebhook({ secret: "short", timestamp: 1, body: "x" }));
  assert.throws(() => signRenderWebhook({ secret, timestamp: 1, body: "x".repeat(256 * 1024 + 1) }));
});
test("rejects unsupported body types and invalid tolerance", () => {
  assert.throws(() => signRenderWebhook({ secret, timestamp: 1, body: {} }));
  const signed = signRenderWebhook({ secret, timestamp: 1, body: "x" });
  assert.throws(() => verifyRenderWebhook({ secret, header: signed.header, body: "x", nowSeconds: 1, toleranceSeconds: 9999 }));
});
