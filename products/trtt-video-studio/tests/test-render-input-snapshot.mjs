import test from "node:test";
import assert from "node:assert/strict";
import { createRenderInputSnapshot, verifyRenderInputSnapshot } from "../prototype/render-input-snapshot.mjs";
const base = {
  tenantId: "tenant-1", projectId: "project-1", revision: 3,
  createdAt: "2026-12-04T10:00:00Z",
  timeline: { tracks: [{ id: "track-1", clips: [{ assetId: "asset-1", start: 0, duration: 10 }] }] },
  sources: [{ assetId: "asset-1", checksum: "a".repeat(64), size: 1024, contentType: "video/mp4" }]
};
test("creates deterministic immutable render-input snapshots", () => {
  const a = createRenderInputSnapshot(base);
  const b = createRenderInputSnapshot({ ...base, sources: [...base.sources].reverse() });
  assert.equal(a.sha256, b.sha256);
  assert.equal(a.schema, "trtt.video.render-input.v1");
  assert.ok(Object.isFrozen(a));
});
test("source ordering does not affect the snapshot hash", () => {
  const sources = [
    { assetId: "asset-b", checksum: "b".repeat(64), size: 200, contentType: "audio/mpeg" },
    { assetId: "asset-a", checksum: "a".repeat(64), size: 100, contentType: "video/mp4" }
  ];
  assert.equal(createRenderInputSnapshot({ ...base, sources }).sha256,
    createRenderInputSnapshot({ ...base, sources: [...sources].reverse() }).sha256);
});
test("timeline change or source digest change changes snapshot hash", () => {
  const first = createRenderInputSnapshot(base);
  assert.notEqual(first.sha256, createRenderInputSnapshot({ ...base, timeline: { tracks: [] } }).sha256);
  assert.notEqual(first.sha256, createRenderInputSnapshot({ ...base, sources: [{ ...base.sources[0], checksum: "b".repeat(64) }] }).sha256);
});
test("verifies untampered snapshot and rejects modified content", () => {
  const snapshot = createRenderInputSnapshot(base);
  assert.equal(verifyRenderInputSnapshot(snapshot).valid, true);
  assert.throws(() => verifyRenderInputSnapshot({ ...snapshot, revision: 4 }), error => error.code === "SNAPSHOT_HASH_MISMATCH");
});
test("requires valid tenant, project and positive revision", () => {
  for (const patch of [{ tenantId: "" }, { projectId: "" }, { revision: 0 }, { revision: 1.5 }]) {
    assert.throws(() => createRenderInputSnapshot({ ...base, ...patch }));
  }
});
test("requires a plain JSON object as the timeline root", () => {
  assert.throws(() => createRenderInputSnapshot({ ...base, timeline: [] }));
  assert.throws(() => createRenderInputSnapshot({ ...base, timeline: new Date() }));
});
test("rejects prototype-pollution keys and credential-bearing fields", () => {
  const polluted = JSON.parse('{"tracks":[],"__proto__":{"admin":true}}');
  assert.throws(() => createRenderInputSnapshot({ ...base, timeline: polluted }), error => error.code === "UNSAFE_TIMELINE_KEY");
  for (const key of ["authorization", "cookie", "password", "secret", "token", "signedUrl", "downloadUrl"]) {
    assert.throws(() => createRenderInputSnapshot({ ...base, timeline: { [key]: "secret" } }),
      error => error.code === "SENSITIVE_TIMELINE_FIELD");
  }
});
test("rejects remote media URLs in snapshots", () => {
  assert.throws(() => createRenderInputSnapshot({ ...base, timeline: { clipUrl: "https://cdn.example.test/video.mp4" } }),
    error => error.code === "REMOTE_MEDIA_URL_REJECTED");
});
test("rejects undefined, functions, symbols, class instances and non-finite values", () => {
  for (const value of [undefined, () => {}, Symbol("x"), new Date(), NaN, Infinity]) {
    assert.throws(() => createRenderInputSnapshot({ ...base, timeline: { value } }));
  }
});
test("rejects excessive nesting, arrays, objects and strings", () => {
  let deep = "end";
  for (let i = 0; i < 34; i += 1) deep = { child: deep };
  assert.throws(() => createRenderInputSnapshot({ ...base, timeline: { deep } }), error => error.code === "TIMELINE_TOO_DEEP");
  assert.throws(() => createRenderInputSnapshot({ ...base, timeline: { items: Array(10001).fill(1) } }), error => error.code === "TIMELINE_ARRAY_TOO_LARGE");
  assert.throws(() => createRenderInputSnapshot({ ...base, timeline: { value: "x".repeat(10001) } }), error => error.code === "TIMELINE_VALUE_TOO_LARGE");
});
test("rejects duplicate source asset IDs and invalid source metadata", () => {
  assert.throws(() => createRenderInputSnapshot({ ...base, sources: [base.sources[0], base.sources[0]] }), error => error.code === "DUPLICATE_ASSET");
  assert.throws(() => createRenderInputSnapshot({ ...base, sources: [{ ...base.sources[0], checksum: "bad" }] }));
  assert.throws(() => createRenderInputSnapshot({ ...base, sources: [{ ...base.sources[0], size: 0 }] }));
});
