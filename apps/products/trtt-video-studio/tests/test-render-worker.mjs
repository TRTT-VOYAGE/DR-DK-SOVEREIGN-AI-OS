import test from "node:test";
import assert from "node:assert/strict";
import { createRenderWorker } from "../prototype/render-worker.mjs";

function makeQueue() {
  const jobs = new Map();
  let nextId = 0;
  return {
    jobs,
    async enqueue() {
      const job = {
        id: String(++nextId), projectId: "project-a", attempts: 0,
        status: "queued", progress: 0, outputKey: null,
      };
      jobs.set(job.id, job);
      return job;
    },
    async claim(workerId) {
      const job = [...jobs.values()].find(item => item.status === "queued");
      if (!job) return null;
      Object.assign(job, { status: "running", workerId, attempts: job.attempts + 1 });
      return structuredClone(job);
    },
    async heartbeat(id, workerId, progress) {
      const job = jobs.get(id);
      assert.equal(job.workerId, workerId);
      assert.equal(job.status, "running");
      assert.ok(progress >= job.progress && progress <= 99);
      job.progress = progress;
      return structuredClone(job);
    },
    async complete(id, workerId, outputKey) {
      const job = jobs.get(id);
      assert.equal(job.workerId, workerId);
      Object.assign(job, { status: "succeeded", progress: 100, outputKey });
      return structuredClone(job);
    },
    async fail(id, workerId, error) {
      const job = jobs.get(id);
      assert.equal(job.workerId, workerId);
      Object.assign(job, { status: "failed", error: String(error) });
      return structuredClone(job);
    },
    async cancel(id) {
      const job = jobs.get(id);
      if (!job) return null;
      Object.assign(job, { status: "cancelled" });
      return structuredClone(job);
    },
  };
}

test("worker reports progress and completes only with a durable output key", async () => {
  const queue = makeQueue();
  await queue.enqueue();
  const worker = createRenderWorker({
    queue,
    workerId: "worker-1",
    processor: async ({ reportProgress }) => {
      await reportProgress(25);
      await reportProgress(90);
      return { outputKey: "projects/project-a/exports/final.mp4" };
    },
  });

  const result = await worker.processOne();
  assert.equal(result.status, "completed");
  assert.equal(result.job.status, "succeeded");
  assert.equal(result.job.progress, 100);
});

test("worker records processor failures through the queue", async () => {
  const queue = makeQueue();
  await queue.enqueue();
  const worker = createRenderWorker({
    queue,
    workerId: "worker-2",
    processor: async () => {
      throw new Error("encoder crashed");
    },
  });

  const result = await worker.processOne();
  assert.equal(result.status, "failed");
  assert.match(result.job.error, /encoder crashed/);
});

test("worker rejects a processor that returns no output key", async () => {
  const queue = makeQueue();
  await queue.enqueue();
  const worker = createRenderWorker({
    queue,
    workerId: "worker-3",
    processor: async () => ({ bytesWritten: 1024 }),
  });

  const result = await worker.processOne();
  assert.equal(result.status, "failed");
  assert.match(result.job.error, /durable outputKey/);
});

test("stop prevents new claims", async () => {
  const queue = makeQueue();
  await queue.enqueue();
  const worker = createRenderWorker({
    queue,
    workerId: "worker-4",
    processor: async () => ({ outputKey: "exports/out.mp4" }),
  });

  worker.stop();
  assert.equal((await worker.processOne()).status, "stopped");
  assert.equal(worker.activeCount, 0);
});

test("telemetry exceptions do not fail a render", async () => {
  const queue = makeQueue();
  await queue.enqueue();
  const worker = createRenderWorker({
    queue,
    workerId: "worker-5",
    onEvent: () => { throw new Error("telemetry offline"); },
    processor: async () => ({ outputKey: "exports/safe.mp4" }),
  });

  assert.equal((await worker.processOne()).status, "completed");
});
