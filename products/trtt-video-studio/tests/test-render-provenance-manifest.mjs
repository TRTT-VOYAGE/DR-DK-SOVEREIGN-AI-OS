import test from "node:test";
import assert from "node:assert/strict";
import { canonicalJson, createRenderProvenanceManifest, verifyRenderProvenanceManifest, signRenderProvenanceManifest } from "../prototype/render-provenance-manifest.mjs";

const base = {
  tenantId: "tenant-1", projectId: "project-1", renderJobId: "job-1",
  timelineRevision: 7, createdAt: "2026-12-04T10:00:00.000Z",
  engine: "trtt-render", engineVersion: "1.2.3",
  sources: [
    { assetId: "asset-b", checksum: "b".repeat(64), size: 2000, contentType: "video/mp4" },
    { assetId: "asset-a", checksum: "a".repeat(64), size: 1000, contentType: "audio/mpeg" }
  ],
  output: {
    checksum: "c".repeat(64), size: 3000, contentType: "video/mp4",
    width: 1920, height: 1080, frameRate: 30, durationSeconds: 30,
    videoCodec: "h264", audioCodec: "aac"
  }
};
test("canonical JSON sorts nested object keys but preserves array order", () => {
  assert.equal(canonicalJson({ z: 1, a: { y: 2, b: 3 }, list: [2, 1] }),
    '{"a":{"b":3,"y":2},"list":[2,1],"z":1}');
});
test("manifest normalizes sources into deterministic asset-id order", () => {
  const manifest = createRenderProvenanceManifest(base);
  assert.deepEqual(manifest.sources.map(x => x.assetId), ["asset-a", "asset-b"]);
  assert.equal(manifest.schema, "trtt.video.render-provenance.v1");
  assert.match(manifest.manifestHash, /^[a-f0-9]{64}$/);
});
test("identical inputs produce identical manifest hashes", () => {
  const a = createRenderProvenanceManifest(base);
  const b = createRenderProvenanceManifest({ ...base, sources: [...base.sources].reverse() });
  assert.equal(a.manifestHash, b.manifestHash);
});
test("changed output bytes change the manifest digest", () => {
  const a = createRenderProvenanceManifest(base);
  const b = createRenderProvenanceManifest({ ...base, output: { ...base.output, checksum: "d".repeat(64) } });
  assert.notEqual(a.manifestHash, b.manifestHash);
});
test("changed timeline revision changes the manifest digest", () => {
  const a = createRenderProvenanceManifest(base);
  const b = createRenderProvenanceManifest({ ...base, timelineRevision: 8 });
  assert.notEqual(a.manifestHash, b.manifestHash);
});
test("valid manifest verifies as unsigned", () => {
  const manifest = createRenderProvenanceManifest(base);
  assert.deepEqual(verifyRenderProvenanceManifest(manifest), {
    valid: true, manifestHash: manifest.manifestHash, signed: false
  });
});
test("tampered manifest is rejected", () => {
  const manifest = createRenderProvenanceManifest(base);
  assert.throws(() => verifyRenderProvenanceManifest({ ...manifest, output: { ...manifest.output, size: 4000 } }),
    error => error.code === "MANIFEST_HASH_MISMATCH");
});
test("duplicate source asset IDs are rejected", () => {
  assert.throws(() => createRenderProvenanceManifest({
    ...base, sources: [base.sources[0], base.sources[0]]
  }), error => error.code === "DUPLICATE_SOURCE");
});
test("manifest requires bounded source list", () => {
  for (const sources of [[], Array.from({ length: 1001 }, (_, i) => ({ assetId: "asset-" + i, checksum: "a".repeat(64), size: 1, contentType: "video/mp4" }))]) {
    assert.throws(() => createRenderProvenanceManifest({ ...base, sources }));
  }
});
test("manifest rejects unsafe IDs and malformed digests", () => {
  for (const patch of [
    { tenantId: "../other" },
    { projectId: "" },
    { renderJobId: " " },
    { output: { ...base.output, checksum: "nope" } },
    { sources: [{ ...base.sources[0], checksum: "z".repeat(64) }] }
  ]) assert.throws(() => createRenderProvenanceManifest({ ...base, ...patch }));
});
test("manifest rejects invalid timestamps, revisions and engine versions", () => {
  for (const patch of [
    { createdAt: "yesterday-ish" },
    { timelineRevision: 0 },
    { engine: "" },
    { engineVersion: "x".repeat(65) }
  ]) assert.throws(() => createRenderProvenanceManifest({ ...base, ...patch }));
});
test("manifest rejects unsafe output dimensions, duration, frame rate and codecs", () => {
  for (const output of [
    { ...base.output, width: 0 },
    { ...base.output, height: 20000 },
    { ...base.output, durationSeconds: 0 },
    { ...base.output, frameRate: 241 },
    { ...base.output, videoCodec: "../bad" },
    { ...base.output, audioCodec: "bad codec" }
  ]) assert.throws(() => createRenderProvenanceManifest({ ...base, output }));
});
test("manifest rejects zero and excessive media byte lengths", () => {
  for (const size of [0, 100 * 1024 ** 3 + 1]) {
    assert.throws(() => createRenderProvenanceManifest({ ...base, output: { ...base.output, size } }));
  }
});
test("signing requires an injected signer and returns a key envelope", async () => {
  const manifest = createRenderProvenanceManifest(base);
  await assert.rejects(signRenderProvenanceManifest(manifest), /signer adapter/);
  const signed = await signRenderProvenanceManifest(manifest, {
    async sign(input) {
      assert.equal(input.digest, manifest.manifestHash);
      assert.equal(input.purpose, "video-studio-render-provenance");
      return { signature: "signed-value", keyId: "kms-key-1", algorithm: "ECDSA_P256_SHA256" };
    }
  });
  assert.equal(signed.signature, "signed-value");
  assert.equal(signed.keyId, "kms-key-1");
});
test("signed manifest verification requires a verifier", async () => {
  const manifest = createRenderProvenanceManifest(base);
  const signed = await signRenderProvenanceManifest(manifest, {
    async sign() { return { signature: "sig", keyId: "key-1" }; }
  });
  assert.throws(() => verifyRenderProvenanceManifest(signed), error => error.code === "SIGNATURE_VERIFIER_REQUIRED");
});
test("signed manifest verification validates digest and signature envelope", async () => {
  const manifest = createRenderProvenanceManifest(base);
  const signed = await signRenderProvenanceManifest(manifest, {
    async sign() { return { signature: "sig", keyId: "key-1", algorithm: "KMS" }; }
  });
  assert.equal(verifyRenderProvenanceManifest(signed, {
    signatureVerifier: { verify(input) { return input.digest === manifest.manifestHash && input.signature === "sig"; } }
  }).signed, true);
  assert.throws(() => verifyRenderProvenanceManifest(signed, {
    signatureVerifier: { verify() { return false; } }
  }), error => error.code === "INVALID_SIGNATURE");
});
test("signer cannot return an incomplete envelope", async () => {
  const manifest = createRenderProvenanceManifest(base);
  await assert.rejects(signRenderProvenanceManifest(manifest, {
    async sign() { return { signature: "sig" }; }
  }), error => error.code === "INVALID_SIGNATURE_ENVELOPE");
});
test("unknown manifest schema is rejected", () => {
  assert.throws(() => verifyRenderProvenanceManifest({ schema: "v99" }), error => error.code === "UNKNOWN_SCHEMA");
});
