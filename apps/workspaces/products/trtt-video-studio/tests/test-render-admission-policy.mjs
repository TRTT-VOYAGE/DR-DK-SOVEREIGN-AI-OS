import test from "node:test";
import assert from "node:assert/strict";
import { createRenderAdmissionPolicy, estimateRenderResources, getRenderPlanLimits, RenderAdmissionError } from "../prototype/render-admission-policy.mjs";

const principal = { verified: true, tenantId: "tenant-1", subject: "user-1" };
const request = { width: 1920, height: 1080, durationSeconds: 60, frameRate: 30, videoCodec: "h264", sourceBytes: 100 * 1024 * 1024 };
function fixture({ plan = "free", usage = { activeRenders: 0, sourceBytes: 0 }, reserve, release, clock = () => 1800000000000 } = {}) {
  const calls = [];
  const policy = createRenderAdmissionPolicy({
    entitlementResolver: async input => { calls.push(["entitlement", input]); return { plan }; },
    usageResolver: async input => { calls.push(["usage", input]); return usage; },
    reservationAdapter: {
      async reserve(input) { calls.push(["reserve", input]); return reserve ? reserve(input) : { id: "reservation-1" }; },
      async release(input) { calls.push(["release", input]); return release ? release(input) : true; }
    },
    clock
  });
  return { policy, calls };
}
test("plan limits are immutable and known", () => {
  for (const plan of ["free", "creator", "studio", "enterprise"]) {
    const limits = getRenderPlanLimits(plan);
    assert.ok(limits.maxDurationSeconds > 0);
    assert.ok(Object.isFrozen(limits));
  }
  assert.throws(() => getRenderPlanLimits("unknown"), error => error.code === "PLAN_NOT_ENTITLED");
});
test("resource estimate computes bitrate, frame count and bounded storage", () => {
  const result = estimateRenderResources({
    width: 1920, height: 1080, durationSeconds: 60, frameRate: 30,
    videoCodec: "h264", audioBitrate: 192000
  });
  assert.equal(result.frameCount, 1800);
  assert.ok(result.estimatedOutputBytes > 0);
  assert.ok(result.estimatedTemporaryBytes > result.estimatedOutputBytes);
  assert.equal(result.videoCodec, "h264");
});
test("resource estimate normalizes common codec aliases", () => {
  assert.equal(estimateRenderResources({ width: 1280, height: 720, durationSeconds: 10, frameRate: 30, videoCodec: "avc1" }).videoCodec, "h264");
  assert.equal(estimateRenderResources({ width: 1280, height: 720, durationSeconds: 10, frameRate: 30, videoCodec: "h265" }).videoCodec, "hevc");
  assert.equal(estimateRenderResources({ width: 1280, height: 720, durationSeconds: 10, frameRate: 30, videoCodec: "av01" }).videoCodec, "av1");
});
test("resource estimate rejects invalid dimensions, duration, frame rate and codec", () => {
  for (const input of [
    { width: 0, height: 720, durationSeconds: 10, frameRate: 30, videoCodec: "h264" },
    { width: 1280, height: 720, durationSeconds: 0, frameRate: 30, videoCodec: "h264" },
    { width: 1280, height: 720, durationSeconds: 10, frameRate: 300, videoCodec: "h264" },
    { width: 1280, height: 720, durationSeconds: 10, frameRate: 30, videoCodec: "bad codec" }
  ]) assert.throws(() => estimateRenderResources(input));
});
test("admission allows a valid free-plan render", async () => {
  const f = fixture();
  const result = await f.policy.evaluate({ principal, projectId: "project-1", request });
  assert.equal(result.allowed, true);
  assert.equal(result.plan, "free");
  assert.equal(result.resources.width, 1920);
  assert.equal(f.calls.length, 2);
});
test("admission rejects missing verified principal", async () => {
  const f = fixture();
  await assert.rejects(f.policy.evaluate({ principal: { ...principal, verified: false }, projectId: "project-1", request }),
    error => error.code === "UNAUTHENTICATED");
});
test("admission rejects untrusted project identifiers", async () => {
  const f = fixture();
  await assert.rejects(f.policy.evaluate({ principal, projectId: "../tenant", request }), /Project id/);
});
test("admission rejects unknown or missing entitlement", async () => {
  const f = fixture({ plan: "trial-unmapped" });
  await assert.rejects(f.policy.evaluate({ principal, projectId: "project-1", request }),
    error => error.code === "PLAN_NOT_ENTITLED");
});
test("admission enforces maximum output duration", async () => {
  const f = fixture();
  await assert.rejects(f.policy.evaluate({ principal, projectId: "project-1", request: { ...request, durationSeconds: 181 } }),
    error => error.code === "DURATION_BUDGET_EXCEEDED");
});
test("admission enforces maximum frame rate", async () => {
  const f = fixture();
  await assert.rejects(f.policy.evaluate({ principal, projectId: "project-1", request: { ...request, frameRate: 60 } }),
    error => error.code === "FRAME_RATE_BUDGET_EXCEEDED");
});
test("admission enforces output resolution and pixel budget", async () => {
  const f = fixture();
  await assert.rejects(f.policy.evaluate({ principal, projectId: "project-1", request: { ...request, resolution: "4320p" } }));
});
test("admission enforces video codec entitlements", async () => {
  const f = fixture();
  await assert.rejects(f.policy.evaluate({ principal, projectId: "project-1", request: { ...request, videoCodec: "prores" } }),
    error => error.code === "CODEC_NOT_ENTITLED");
});
test("admission enforces output-byte estimates", async () => {
  const f = fixture();
  await assert.rejects(f.policy.evaluate({ principal, projectId: "project-1", request: { ...request, durationSeconds: 180, videoBitrate: 500000000 } }));
});
test("admission enforces source quota including current usage", async () => {
  const f = fixture({ usage: { activeRenders: 0, sourceBytes: 2 * 1024 ** 3 - 10 } });
  await assert.rejects(f.policy.evaluate({ principal, projectId: "project-1", request }),
    error => error.code === "SOURCE_QUOTA_EXCEEDED");
});
test("admission enforces concurrent render limits", async () => {
  const f = fixture({ usage: { activeRenders: 1, sourceBytes: 0 } });
  await assert.rejects(f.policy.evaluate({ principal, projectId: "project-1", request }),
    error => error.code === "CONCURRENCY_LIMIT_REACHED");
});
test("admission enforces explicit bitrate limits", async () => {
  const f = fixture();
  await assert.rejects(f.policy.evaluate({ principal, projectId: "project-1", request: { ...request, videoBitrate: 30000000 } }),
    error => error.code === "BITRATE_BUDGET_EXCEEDED");
});
test("usage resolver counters are validated", async () => {
  const f = fixture({ usage: { activeRenders: -1, sourceBytes: 0 } });
  await assert.rejects(f.policy.evaluate({ principal, projectId: "project-1", request }), /invalid counters/);
});
test("reserve performs entitlement and usage checks before creating a reservation", async () => {
  const f = fixture();
  const result = await f.policy.reserve({ principal, projectId: "project-1", request });
  assert.equal(result.reservationId, "reservation-1");
  const call = f.calls.find(x => x[0] === "reserve")[1];
  assert.equal(call.tenantId, principal.tenantId);
  assert.equal(call.subject, principal.subject);
  assert.equal(call.plan, "free");
  assert.equal(Date.parse(call.expiresAt), 1800000000000 + 15 * 60 * 1000);
});
test("reserve rejects malformed reservation response", async () => {
  const f = fixture({ reserve: async () => ({}) });
  await assert.rejects(f.policy.reserve({ principal, projectId: "project-1", request }), /invalid reservation/);
});
test("release is tenant scoped and requires a verified principal", async () => {
  const f = fixture();
  await assert.rejects(f.policy.release({ principal: { ...principal, verified: false }, reservationId: "reservation-1" }),
    error => error.code === "UNAUTHENTICATED");
  await f.policy.release({ principal, reservationId: "reservation-1", reason: "operator cancel!" });
  const call = f.calls.find(x => x[0] === "release")[1];
  assert.equal(call.tenantId, principal.tenantId);
  assert.equal(call.reason, "operator cancel");
});
test("release rejects unsafe reservation identifiers", async () => {
  const f = fixture();
  await assert.rejects(f.policy.release({ principal, reservationId: "../unsafe" }), /Reservation id/);
});
test("policy factory requires trusted resolvers and adapters", () => {
  assert.throws(() => createRenderAdmissionPolicy(), /resolvers/);
  assert.throws(() => createRenderAdmissionPolicy({ entitlementResolver() {}, usageResolver() {} }), /reservation adapter/);
});
