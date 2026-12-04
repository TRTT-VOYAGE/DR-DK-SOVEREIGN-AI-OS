import test from "node:test";
import assert from "node:assert/strict";
import { createMediaSecurityPipeline, detectMediaContainerSignature, MediaSecurityError } from "../prototype/media-ingest-security-pipeline.mjs";

const digest = "a".repeat(64);
const principalInput = {
  objectKey: "tenant-1/project-1/media-1",
  tenantId: "tenant-1", projectId: "project-1",
  contentType: "video/mp4", size: 1024, checksum: digest,
  head: { size: 1024, checksum: digest }
};
const mp4 = Buffer.concat([Buffer.from([0,0,0,24]), Buffer.from("ftypisom")]);
function fixture(options = {}) {
  const calls = [];
  const scanner = options.scanner ?? { async scan(input) { calls.push(["scan", input]); return { verdict: "clean", engine: "test-engine", signature: "none" }; } };
  const probe = options.probe ?? {
    async readPrefix(input) { calls.push(["prefix", input]); return options.prefix ?? mp4; },
    async inspect(input) { calls.push(["probe", input]); return options.media ?? {
      format: "iso-bmff", durationSeconds: 30, width: 1920, height: 1080,
      frameRate: 30, videoCodec: "h264", audioCodec: "aac", audioChannels: 2,
      audioSampleRate: 48000, metadata: { encoder: "test", gps: "secret-location", title: "private title" }
    }; }
  };
  const quarantine = options.quarantine ?? { async moveToQuarantine(input) { calls.push(["quarantine", input]); return { moved: true }; } };
  const pipeline = createMediaSecurityPipeline({
    scanner, probe, quarantine, clock: () => 1800000000000,
    ...(options.config ?? {})
  });
  return { pipeline, calls };
}

test("detects ISO BMFF signatures without trusting the MIME label", () => {
  assert.deepEqual(detectMediaContainerSignature(mp4), { format: "iso-bmff", confidence: "signature" });
});
test("detects WebM, WAV, MPEG audio, FLAC, Ogg, JPEG, PNG, WebP and executable signatures", () => {
  const fixtures = [
    [Buffer.from([0x1a,0x45,0xdf,0xa3,0,0,0,0,0,0,0,0]), "webm"],
    [Buffer.concat([Buffer.from("RIFF"),Buffer.alloc(4),Buffer.from("WAVE")]), "wav"],
    [Buffer.from("ID3xxxxxxxxx"), "mpeg-audio"],
    [Buffer.from("fLaCxxxxxxxx"), "flac"],
    [Buffer.from("OggSxxxxxxxx"), "ogg"],
    [Buffer.from([0xff,0xd8,0xff,0,0,0,0,0,0,0,0,0]), "jpeg"],
    [Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,0]), "png"],
    [Buffer.concat([Buffer.from("RIFF"),Buffer.alloc(4),Buffer.from("WEBP")]), "webp"],
    [Buffer.from("MZxxxxxxxxxx"), "executable"],
    [Buffer.from([0x7f,0x45,0x4c,0x46,0,0,0,0,0,0,0,0]), "executable"]
  ];
  for (const [bytes, format] of fixtures) assert.equal(detectMediaContainerSignature(bytes).format, format);
});
test("unknown and truncated bytes never receive a positive signature", () => {
  assert.equal(detectMediaContainerSignature(Buffer.from("short")).confidence, "insufficient");
  assert.equal(detectMediaContainerSignature(Buffer.alloc(32, 0x41)).confidence, "none");
});
test("accepts a clean file with matching digest, container and bounded metadata", async () => {
  const f = fixture();
  const result = await f.pipeline.inspect(principalInput);
  assert.equal(result.accepted, true);
  assert.equal(result.status, "clean");
  assert.equal(result.media.width, 1920);
  assert.equal(result.media.metadata.encoder, "test");
  assert.equal("gps" in result.media.metadata, false);
  assert.equal("title" in result.media.metadata, false);
  assert.deepEqual(f.calls.map(x => x[0]), ["scan", "prefix", "probe"]);
});
test("rejects a missing or malformed scanner adapter", () => {
  assert.throws(() => createMediaSecurityPipeline(), /adapter is incomplete/);
  assert.throws(() => createMediaSecurityPipeline({ scanner: {}, probe: {}, quarantine: {} }), /adapter is incomplete/);
});
test("rejects invalid object keys, tenant identifiers, MIME, size and digest", async () => {
  const f = fixture();
  for (const [patch, pattern] of [
    [{ objectKey: "../secret" }, /unsafe/],
    [{ tenantId: "" }, /Tenant id/],
    [{ contentType: "application/x-msdownload" }, /content type/],
    [{ size: 0 }, /Media size/],
    [{ checksum: "not-a-digest" }, /SHA-256/]
  ]) await assert.rejects(f.pipeline.inspect({ ...principalInput, ...patch }), pattern);
});
test("rejects stored object whose server-computed digest differs", async () => {
  const f = fixture();
  await assert.rejects(f.pipeline.inspect({ ...principalInput, head: { size: 1024, checksum: "b".repeat(64) } }),
    error => error.code === "MEDIA_INTEGRITY_MISMATCH");
});
test("infected objects are quarantined and never accepted", async () => {
  const f = fixture({ scanner: { async scan() { return { verdict: "infected", engine: "clam", signature: "Eicar-Test" }; } } });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "MALWARE_DETECTED");
  assert.equal(f.calls.filter(x => x[0] === "quarantine").length, 1);
});
test("unknown malware verdict fails closed when scanning is required", async () => {
  const f = fixture({ scanner: { async scan() { return { verdict: "unknown", engine: "offline" }; } } });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "MALWARE_VERDICT_UNKNOWN");
});
test("scanner errors fail closed by default", async () => {
  const f = fixture({ scanner: { async scan() { throw new Error("scanner offline"); } } });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "MALWARE_SCAN_UNAVAILABLE");
});
test("malformed malware verdicts are rejected", async () => {
  const f = fixture({ scanner: { async scan() { return { verdict: "probably-clean" }; } } });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "INVALID_MALWARE_VERDICT");
});
test("MIME and byte-signature mismatch triggers quarantine", async () => {
  const f = fixture({ prefix: Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,0]) });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "MEDIA_MIME_MISMATCH");
  assert.equal(f.calls.filter(x => x[0] === "quarantine").length, 1);
});
test("executable and unsupported containers are quarantined", async () => {
  const f = fixture({ prefix: Buffer.from("MZxxxxxxxxxx") });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "MEDIA_CONTAINER_REJECTED");
});
test("probe format mismatch is quarantined", async () => {
  const f = fixture({ media: { format: "webm", durationSeconds: 10 } });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "MEDIA_PROBE_MISMATCH");
});
test("probe duration and dimension limits are enforced", async () => {
  for (const media of [
    { format: "iso-bmff", durationSeconds: 20000 },
    { format: "iso-bmff", durationSeconds: 10, width: 20000 },
    { format: "iso-bmff", durationSeconds: 10, height: 0 }
  ]) {
    const f = fixture({ media });
    await assert.rejects(f.pipeline.inspect(principalInput), error => error instanceof RangeError || error instanceof MediaSecurityError);
  }
});
test("probe frame rate, audio channels and sample rate are bounded", async () => {
  for (const media of [
    { format: "iso-bmff", frameRate: 241 },
    { format: "iso-bmff", audioChannels: 33 },
    { format: "iso-bmff", audioSampleRate: 7999 }
  ]) {
    const f = fixture({ media });
    await assert.rejects(f.pipeline.inspect(principalInput), MediaSecurityError);
  }
});
test("probe metadata is allowlisted, bounded and privacy-filtered", async () => {
  const f = fixture({ media: {
    format: "iso-bmff", metadata: {
      encoder: "ffmpeg", gpsLocation: "x", author: "x", deviceSerial: "x",
      comment: "x", email: "x", custom: "safe"
    }
  } });
  const result = await f.pipeline.inspect(principalInput);
  assert.deepEqual(result.media.metadata, { encoder: "ffmpeg", custom: "safe" });
});
test("invalid metadata structures and values are rejected", async () => {
  for (const metadata of [[], { "bad key": "x" }, { encoder: 42 }, Object.fromEntries(Array.from({ length: 41 }, (_, i) => ["k" + i, "v"]))]) {
    const f = fixture({ media: { format: "iso-bmff", metadata } });
    await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "MEDIA_METADATA_REJECTED");
  }
});
test("scanner and probe timeouts are bounded", async () => {
  const f = fixture({
    scanner: { async scan() { return new Promise(() => {}); } },
    config: { scanTimeoutMs: 100 }
  });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "MALWARE_SCAN_UNAVAILABLE");
});
test("probe timeout fails closed", async () => {
  const f = fixture({
    probe: {
      async readPrefix() { return mp4; },
      async inspect() { return new Promise(() => {}); }
    },
    config: { probeTimeoutMs: 100 }
  });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "MEDIA_PROBE_UNAVAILABLE");
});
test("scanner and probe timeout configuration is bounded", () => {
  const f = fixture();
  assert.throws(() => createMediaSecurityPipeline({
    scanner: { scan() {} }, probe: { inspect() {}, readPrefix() {} }, quarantine: { moveToQuarantine() {} },
    scanTimeoutMs: 1
  }), /outside the permitted range/);
});
test("optional scanner does not silently convert an infected verdict into clean", async () => {
  const f = fixture({
    scanner: { async scan() { return { verdict: "infected", engine: "test" }; } },
    config: { requireScanner: false }
  });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "MALWARE_DETECTED");
});
test("optional unknown scan verdict remains explicitly unknown", async () => {
  const f = fixture({
    scanner: { async scan() { return { verdict: "unknown", engine: "offline" }; } },
    config: { requireScanner: false }
  });
  const result = await f.pipeline.inspect(principalInput);
  assert.equal(result.malware.verdict, "unknown");
  assert.equal(result.accepted, true);
});
test("optional probe failure returns review_required rather than approved", async () => {
  const f = fixture({
    probe: { async readPrefix() { throw new Error("offline"); }, async inspect() { throw new Error("offline"); } },
    config: { requireProbe: false }
  });
  const result = await f.pipeline.inspect(principalInput);
  assert.equal(result.status, "review_required");
  assert.equal(result.accepted, false);
});
test("cancellation is surfaced as a fail-closed inspection error", async () => {
  const controller = new AbortController();
  controller.abort();
  const f = fixture();
  await assert.rejects(f.pipeline.inspect(principalInput, { signal: controller.signal }), error =>
    ["MALWARE_SCAN_UNAVAILABLE", "MEDIA_INSPECTION_CANCELLED"].includes(error.code));
});
test("probe cannot inject unsafe codec identifiers", async () => {
  const f = fixture({ media: { format: "iso-bmff", videoCodec: "h264\n<script>" } });
  await assert.rejects(f.pipeline.inspect(principalInput), error => error.code === "INVALID_MEDIA_PROBE");
});
test("scanner metadata is bounded before it is returned", async () => {
  const f = fixture({ scanner: { async scan() { return { verdict: "clean", engine: "x".repeat(81) }; } } });
  await assert.rejects(f.pipeline.inspect(principalInput), /Scanner engine/);
});
test("timestamps are derived from the injected clock", async () => {
  const f = fixture();
  const result = await f.pipeline.inspect(principalInput);
  assert.equal(result.inspectedAt, "2027-01-15T08:00:00.000Z");
});
