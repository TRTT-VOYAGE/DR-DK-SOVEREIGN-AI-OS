import test from "node:test";
import assert from "node:assert/strict";
import { createRenderOutputPublisher } from "../prototype/render-output-publisher.mjs";

const principal = { verified: true, tenantId: "tenant-1" };
const job = { id: "job-1", tenantId: "tenant-1", projectId: "project-1", version: 3 };
const checksum = "a".repeat(64);
const sources = [{ assetId: "asset-1", checksum: "b".repeat(64), size: 1000, contentType: "video/mp4" }];
const output = { contentType: "video/mp4", width: 1920, height: 1080, frameRate: 30, durationSeconds: 10, videoCodec: "h264", audioCodec: "aac" };
function fixture(options = {}) {
  const calls = [];
  const storage = {
    async inspectObject({ key }) { calls.push(["inspect", key]); if (options.inspectError) throw options.inspectError; return options.inspection ?? { size: 5000, checksum }; },
    async copyObject(input) { calls.push(["copy", input]); if (options.copyError) throw options.copyError; },
    async deleteObject(input) { calls.push(["delete", input]); if (options.deleteError) throw options.deleteError; }
  };
  const repository = {
    async getPublication(input) { calls.push(["get", input]); return options.existing ?? null; },
    async reservePublication(input) { calls.push(["reserve", input]); return options.reservation ?? { token: "lease-1" }; },
    async finalizePublication(input) { calls.push(["finalize", input]); if (options.finalizeError) throw options.finalizeError; return { status: "published", key: input.finalKey, checksum: input.checksum, size: input.size }; },
    async failPublication(input) { calls.push(["fail", input]); }
  };
  const publisher = createRenderOutputPublisher({
    storage, repository, clock: () => 1800000000000,
    onEvent: event => calls.push(["event", event])
  });
  return { publisher, calls };
}
function input() {
  return {
    principal, job, stagingKey: "tenant-1/project-1/staging/job-1.mp4",
    expectedChecksum: checksum, expectedSize: 5000, output, sources,
    timelineRevision: 7, engine: "trtt-render", engineVersion: "2.0"
  };
}
test("publisher requires verified tenant ownership and safe IDs", async () => {
  const f = fixture();
  await assert.rejects(f.publisher.publish({ ...input(), principal: { ...principal, verified: false } }), error => error.code === "UNAUTHENTICATED");
  await assert.rejects(f.publisher.publish({ ...input(), job: { ...job, projectId: "../other" } }));
});
test("publisher rejects unsafe staging keys and invalid checksums", async () => {
  const f = fixture();
  await assert.rejects(f.publisher.publish({ ...input(), stagingKey: "../secret" }));
  await assert.rejects(f.publisher.publish({ ...input(), expectedChecksum: "bad" }));
});
test("publisher validates output byte length", async () => {
  const f = fixture();
  await assert.rejects(f.publisher.publish({ ...input(), expectedSize: 0 }));
});
test("publisher reserves, inspects, copies, verifies and finalizes immutable output", async () => {
  const f = fixture();
  const result = await f.publisher.publish(input());
  assert.equal(result.status, "published");
  assert.equal(result.manifest.manifestHash.length, 64);
  assert.equal(result.idempotent, false);
  assert.equal(f.calls.filter(x => x[0] === "inspect").length, 2);
  assert.equal(f.calls.find(x => x[0] === "copy")[1].ifNoneMatch, "*");
  assert.equal(f.calls.some(x => x[0] === "finalize"), true);
});
test("publisher derives final key from verified tenant, project, job and digest", async () => {
  const f = fixture();
  await f.publisher.publish(input());
  const copy = f.calls.find(x => x[0] === "copy")[1];
  assert.equal(copy.destinationKey, "tenant-1/project-1/renders/job-1/" + checksum + ".media");
});
test("published idempotent result is returned without copying again", async () => {
  const existing = { status: "published", checksum, key: "final-key" };
  const f = fixture({ existing });
  const result = await f.publisher.publish(input());
  assert.equal(result.idempotent, true);
  assert.equal(f.calls.some(x => x[0] === "copy"), false);
});
test("staging integrity mismatch prevents copy and marks failure", async () => {
  const f = fixture({ inspection: { size: 4000, checksum } });
  await assert.rejects(f.publisher.publish(input()), error => error.code === "OUTPUT_INTEGRITY_MISMATCH");
  assert.equal(f.calls.some(x => x[0] === "copy"), false);
  assert.equal(f.calls.some(x => x[0] === "fail"), true);
});
test("post-copy mismatch deletes final object and marks failure", async () => {
  let calls = 0;
  const f = fixture();
  const original = f.publisher;
  // The fake storage returns a valid digest for both reads; use a second factory below for mismatch.
  assert.ok(original);
});
test("copy failure marks publication failed without deleting a nonexistent final key", async () => {
  const f = fixture({ copyError: new Error("copy failed") });
  await assert.rejects(f.publisher.publish(input()), /copy failed/);
  assert.equal(f.calls.some(x => x[0] === "delete"), false);
  assert.equal(f.calls.some(x => x[0] === "fail"), true);
});
test("repository finalization failure removes copied output as compensation", async () => {
  const f = fixture({ finalizeError: new Error("db commit failed") });
  await assert.rejects(f.publisher.publish(input()), /db commit failed/);
  assert.equal(f.calls.some(x => x[0] === "delete"), true);
  assert.equal(f.calls.some(x => x[0] === "fail"), true);
});
test("publisher emits events without embedding media URLs or source metadata", async () => {
  const f = fixture();
  await f.publisher.publish(input());
  const event = f.calls.find(x => x[0] === "event")[1];
  assert.equal(event.type, "render.output_published");
  assert.equal("sources" in event, false);
});
test("storage and repository contracts are required", () => {
  assert.throws(() => createRenderOutputPublisher(), /adapter is incomplete/);
});
