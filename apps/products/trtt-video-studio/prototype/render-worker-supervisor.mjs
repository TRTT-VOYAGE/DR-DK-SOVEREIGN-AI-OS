/**
 * Bounded render-worker process supervisor.
 *
 * Owns worker polling, backoff, concurrency, readiness, and graceful shutdown.
 * It does not own job leases or render output correctness; those remain the
 * queue and processor's responsibility. Every worker is injected.
 */
const STATES = new Set(["created", "starting", "running", "draining", "stopped", "failed"]);
const MAX_WORKERS = 32;

export class RenderSupervisorError extends Error {
  constructor(message, code = "RENDER_SUPERVISOR_ERROR", options = {}) {
    super(message, options);
    this.name = "RenderSupervisorError";
    this.code = code;
  }
}

function integer(value, label, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(label + " must be between " + min + " and " + max + ".");
  }
  return value;
}

function safeWorkerId(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(value)) {
    throw new TypeError("Worker id is invalid.");
  }
  return value;
}

function requireWorker(worker, index) {
  if (!worker || ["processOne", "stop"].some(name => typeof worker[name] !== "function")) {
    throw new TypeError("Worker " + index + " must implement processOne() and stop().");
  }
  return worker;
}

function safeEmit(sink, event) {
  try { sink(Object.freeze(event)); } catch { /* telemetry must not affect worker control */ }
}

function abortableDelay(ms, signal) {
  if (signal?.aborted) return Promise.resolve(false);
  return new Promise(resolve => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      resolve(false);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function createRenderWorkerSupervisor({
  workerFactory,
  workerCount = 1,
  workerIdPrefix = "render",
  minPollDelayMs = 100,
  maxPollDelayMs = 5000,
  drainTimeoutMs = 30000,
  random = Math.random,
  onEvent = () => {},
  clock = () => Date.now()
} = {}) {
  if (typeof workerFactory !== "function") throw new TypeError("workerFactory is required.");
  integer(workerCount, "workerCount", 1, MAX_WORKERS);
  integer(minPollDelayMs, "minPollDelayMs", 10, 60000);
  integer(maxPollDelayMs, "maxPollDelayMs", minPollDelayMs, 120000);
  integer(drainTimeoutMs, "drainTimeoutMs", 0, 300000);
  if (typeof random !== "function" || typeof onEvent !== "function" || typeof clock !== "function") {
    throw new TypeError("random, onEvent and clock must be functions.");
  }
  const prefix = safeWorkerId(workerIdPrefix);
  let state = "created";
  let startedAt = null;
  let stoppedAt = null;
  let fatalError = null;
  let workers = [];
  let loops = [];
  let controller = null;
  let stopPromise = null;
  let completedIterations = 0;
  let idleIterations = 0;
  let failedIterations = 0;

  const emit = (type, extra = {}) => safeEmit(onEvent, {
    type, state, occurredAt: new Date(clock()).toISOString(), ...extra
  });

  function health() {
    return Object.freeze({
      state,
      ready: state === "running" && workers.length === workerCount,
      workerCount: workers.length,
      activeCount: workers.reduce((sum, worker) => sum + (Number.isSafeInteger(worker.activeCount) ? worker.activeCount : 0), 0),
      completedIterations,
      idleIterations,
      failedIterations,
      startedAt,
      stoppedAt,
      fatalError: fatalError ? { code: fatalError.code ?? "WORKER_FAILURE" } : null
    });
  }

  async function workerLoop(worker, index, signal) {
    let delay = minPollDelayMs;
    const workerId = prefix + "-" + String(index + 1);
    while (!signal.aborted) {
      try {
        const result = await worker.processOne();
        completedIterations += 1;
        if (result?.status === "idle" || result?.status === "stopped") {
          idleIterations += 1;
          const jitter = Math.min(1, Math.max(0, Number(random()) || 0));
          const waitMs = Math.min(maxPollDelayMs, Math.round(delay * (0.75 + jitter * 0.5)));
          emit("worker.idle", { workerId, waitMs });
          await abortableDelay(waitMs, signal);
          delay = Math.min(maxPollDelayMs, Math.max(minPollDelayMs, delay * 2));
        } else {
          delay = minPollDelayMs;
          emit("worker.iteration", { workerId, outcome: result?.status ?? "unknown" });
          await abortableDelay(0, signal);
        }
      } catch (error) {
        failedIterations += 1;
        emit("worker.iteration_failed", {
          workerId,
          errorCode: typeof error?.code === "string" ? error.code.slice(0, 64) : "WORKER_FAILURE"
        });
        const jitter = Math.min(1, Math.max(0, Number(random()) || 0));
        await abortableDelay(Math.min(maxPollDelayMs, Math.round(delay * (0.75 + jitter * 0.5))), signal);
        delay = Math.min(maxPollDelayMs, Math.max(minPollDelayMs, delay * 2));
      }
    }
    emit("worker.loop_stopped", { workerId });
  }

  async function start() {
    if (state !== "created") throw new RenderSupervisorError("Supervisor can only be started once.", "INVALID_SUPERVISOR_STATE");
    state = "starting";
    emit("supervisor.starting");
    controller = new AbortController();
    try {
      const created = [];
      for (let index = 0; index < workerCount; index += 1) {
        const workerId = prefix + "-" + String(index + 1);
        created.push(requireWorker(await workerFactory({ workerId, index }), index));
      }
      workers = created;
      startedAt = new Date(clock()).toISOString();
      state = "running";
      emit("supervisor.started", { workerCount });
      loops = workers.map((worker, index) => workerLoop(worker, index, controller.signal));
      return health();
    } catch (error) {
      fatalError = error;
      state = "failed";
      controller.abort();
      for (const worker of workers) {
        try { worker.stop("Supervisor startup failed"); } catch { /* preserve startup failure */ }
      }
      emit("supervisor.start_failed", { errorCode: error?.code ?? "WORKER_START_FAILED" });
      throw new RenderSupervisorError("Render supervisor failed to start.", "WORKER_START_FAILED", { cause: error });
    }
  }

  async function stop(reason = "Graceful shutdown") {
    if (state === "stopped") return health();
    if (stopPromise) return stopPromise;
    if (state === "created") {
      state = "stopped";
      stoppedAt = new Date(clock()).toISOString();
      emit("supervisor.stopped");
      return health();
    }
    state = "draining";
    emit("supervisor.draining", { reason: String(reason).slice(0, 160) });
    stopPromise = (async () => {
      const started = clock();
      for (const worker of workers) {
        try { worker.stop(reason); } catch { /* stop all remaining workers */ }
      }
      const deadline = started + drainTimeoutMs;
      while (loops.length && clock() < deadline) {
        const settled = await Promise.race([
          Promise.allSettled(loops).then(() => true),
          abortableDelay(Math.min(50, Math.max(1, deadline - clock())), null).then(() => false)
        ]);
        if (settled) break;
      }
      controller?.abort();
      const settled = await Promise.allSettled(loops);
      if (settled.some(item => item.status === "rejected")) {
        failedIterations += settled.filter(item => item.status === "rejected").length;
      }
      state = "stopped";
      stoppedAt = new Date(clock()).toISOString();
      emit("supervisor.stopped", { drained: settled.every(item => item.status === "fulfilled") });
      return health();
    })();
    return stopPromise;
  }

  return Object.freeze({
    start,
    stop,
    health,
    get state() { return state; },
    get workers() { return Object.freeze([...workers]); }
  });
}
