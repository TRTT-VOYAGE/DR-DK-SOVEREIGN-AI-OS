import test from "node:test";
import assert from "node:assert/strict";
import { createRenderWorkerSupervisor, RenderSupervisorError } from "../prototype/render-worker-supervisor.mjs";

function makeWorker({ processOne = async () => ({ status: "idle" }), stop = () => {}, activeCount = 0 } = {}) {
  return { processOne, stop, activeCount };
}
test("supervisor validates worker factory and bounded concurrency", () => {
  assert.throws(() => createRenderWorkerSupervisor(), /workerFactory/);
  assert.throws(() => createRenderWorkerSupervisor({ workerFactory() {}, workerCount: 0 }), /workerCount/);
  assert.throws(() => createRenderWorkerSupervisor({ workerFactory() {}, workerCount: 33 }), /workerCount/);
});
test("supervisor validates polling, drain and worker identity configuration", () => {
  const factory = () => makeWorker();
  assert.throws(() => createRenderWorkerSupervisor({ workerFactory: factory, minPollDelayMs: 0 }), /minPollDelayMs/);
  assert.throws(() => createRenderWorkerSupervisor({ workerFactory: factory, minPollDelayMs: 200, maxPollDelayMs: 100 }), /maxPollDelayMs/);
  assert.throws(() => createRenderWorkerSupervisor({ workerFactory: factory, drainTimeoutMs: 500000 }), /drainTimeoutMs/);
  assert.throws(() => createRenderWorkerSupervisor({ workerFactory: factory, workerIdPrefix: "../bad" }), /Worker id/);
});
test("supervisor creates exactly the configured workers with stable IDs", async () => {
  const created = [];
  const supervisor = createRenderWorkerSupervisor({
    workerCount: 3, workerIdPrefix: "video-render",
    workerFactory: async input => { created.push(input); return makeWorker(); },
    drainTimeoutMs: 0
  });
  const result = await supervisor.start();
  assert.equal(result.state, "running");
  assert.equal(result.workerCount, 3);
  assert.deepEqual(created.map(x => x.workerId), ["video-render-1", "video-render-2", "video-render-3"]);
  await supervisor.stop();
  assert.equal(supervisor.state, "stopped");
});
test("supervisor rejects a second start", async () => {
  const supervisor = createRenderWorkerSupervisor({ workerFactory: () => makeWorker(), drainTimeoutMs: 0 });
  await supervisor.start();
  await assert.rejects(supervisor.start(), error => error.code === "INVALID_SUPERVISOR_STATE");
  await supervisor.stop();
});
test("supervisor fails startup if a worker factory returns an invalid worker", async () => {
  const supervisor = createRenderWorkerSupervisor({ workerFactory: () => ({}), drainTimeoutMs: 0 });
  await assert.rejects(supervisor.start(), error => error instanceof RenderSupervisorError && error.code === "WORKER_START_FAILED");
  assert.equal(supervisor.state, "failed");
});
test("supervisor stops workers and emits lifecycle events", async () => {
  const events = [];
  const stops = [];
  const supervisor = createRenderWorkerSupervisor({
    workerCount: 2,
    workerFactory: ({ workerId }) => makeWorker({ stop: reason => stops.push([workerId, reason]) }),
    onEvent: event => events.push(event),
    drainTimeoutMs: 0
  });
  await supervisor.start();
  const result = await supervisor.stop("deploy");
  assert.equal(result.state, "stopped");
  assert.equal(stops.length, 2);
  assert.ok(events.some(event => event.type === "supervisor.started"));
  assert.ok(events.some(event => event.type === "supervisor.draining"));
  assert.ok(events.some(event => event.type === "supervisor.stopped"));
});
test("supervisor stop before start is a valid terminal transition", async () => {
  const supervisor = createRenderWorkerSupervisor({ workerFactory: () => makeWorker() });
  const result = await supervisor.stop();
  assert.equal(result.state, "stopped");
  assert.equal(result.ready, false);
});
test("supervisor stop is idempotent while draining and after stopped", async () => {
  const supervisor = createRenderWorkerSupervisor({ workerFactory: () => makeWorker(), drainTimeoutMs: 0 });
  await supervisor.start();
  const [a, b] = await Promise.all([supervisor.stop(), supervisor.stop()]);
  assert.equal(a.state, "stopped");
  assert.equal(b.state, "stopped");
  assert.equal((await supervisor.stop()).state, "stopped");
});
test("worker loop failures are contained and counted rather than crashing supervisor", async () => {
  let calls = 0;
  const events = [];
  const supervisor = createRenderWorkerSupervisor({
    workerFactory: () => makeWorker({ processOne: async () => { calls += 1; if (calls === 1) throw Object.assign(new Error("oops"), { code: "TEST_FAILURE" }); return { status: "completed" }; } }),
    random: () => 0,
    onEvent: event => events.push(event),
    minPollDelayMs: 10, maxPollDelayMs: 10, drainTimeoutMs: 0
  });
  await supervisor.start();
  await new Promise(resolve => setTimeout(resolve, 30));
  const result = supervisor.health();
  assert.ok(result.failedIterations >= 1);
  assert.ok(events.some(event => event.type === "worker.iteration_failed" && event.errorCode === "TEST_FAILURE"));
  await supervisor.stop();
});
test("telemetry exceptions do not break the supervisor", async () => {
  const supervisor = createRenderWorkerSupervisor({
    workerFactory: () => makeWorker(),
    onEvent: () => { throw new Error("sink failure"); },
    drainTimeoutMs: 0
  });
  assert.equal((await supervisor.start()).state, "running");
  assert.equal((await supervisor.stop()).state, "stopped");
});
test("random jitter values are clamped to a safe interval", async () => {
  const delays = [];
  const original = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...args) => { delays.push(ms); return original(fn, 0, ...args); };
  try {
    const supervisor = createRenderWorkerSupervisor({
      workerFactory: () => makeWorker(),
      random: () => 99,
      minPollDelayMs: 10, maxPollDelayMs: 20,
      drainTimeoutMs: 0
    });
    await supervisor.start();
    await new Promise(resolve => setTimeout(resolve, 5));
    await supervisor.stop();
    assert.ok(delays.every(value => value >= 0));
  } finally { globalThis.setTimeout = original; }
});
test("health reports aggregate active work without exposing job payloads", async () => {
  const supervisor = createRenderWorkerSupervisor({
    workerFactory: () => makeWorker({ activeCount: 2 }),
    drainTimeoutMs: 0
  });
  await supervisor.start();
  const health = supervisor.health();
  assert.equal(health.activeCount, 2);
  assert.equal(health.ready, true);
  assert.equal("payload" in health, false);
  await supervisor.stop();
});
test("worker stop failures do not prevent stopping remaining workers", async () => {
  const stopped = [];
  const supervisor = createRenderWorkerSupervisor({
    workerCount: 2,
    workerFactory: ({ workerId }) => makeWorker({ stop() { stopped.push(workerId); if (workerId.endsWith("1")) throw new Error("stop error"); } }),
    drainTimeoutMs: 0
  });
  await supervisor.start();
  await supervisor.stop();
  assert.equal(stopped.length, 2);
});
test("supervisor uses injected clock for health timestamps", async () => {
  let current = 1800000000000;
  const supervisor = createRenderWorkerSupervisor({
    workerFactory: () => makeWorker(),
    clock: () => current,
    drainTimeoutMs: 0
  });
  await supervisor.start();
  assert.equal(supervisor.health().startedAt, new Date(current).toISOString());
  current += 1000;
  await supervisor.stop();
  assert.equal(supervisor.health().stoppedAt, new Date(current).toISOString());
});
