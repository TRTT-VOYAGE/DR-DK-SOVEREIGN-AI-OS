/**
 * Provider-neutral render worker coordinator.
 *
 * The queue owns leases and state transitions. A processor owns decoding,
 * compositing, encoding, and durable output publication. The coordinator never
 * treats a processor result as complete until the queue accepts completion.
 */
export class RenderWorkerError extends Error {
  constructor(message, options = {}) {
    super(message, options);
    this.name = "RenderWorkerError";
    this.code = options.code ?? "RENDER_WORKER_ERROR";
  }
}

const requiredFunction = (value, name) => {
  if (typeof value !== "function") {
    throw new TypeError(`${name} must be a function`);
  }
};

const isAbort = error => error?.name === "AbortError";

export function createRenderWorker({
  queue,
  processor,
  workerId,
  onEvent = () => {},
} = {}) {
  requiredFunction(processor, "processor");
  requiredFunction(onEvent, "onEvent");

  if (!queue || !["claim", "heartbeat", "complete", "fail", "cancel"].every(
    name => typeof queue[name] === "function"
  )) {
    throw new TypeError("A compatible render job queue is required.");
  }

  if (typeof workerId !== "string" || !workerId.trim()) {
    throw new TypeError("workerId is required.");
  }

  const active = new Map();
  let stopped = false;

  function emit(type, job, extra = {}) {
    try {
      onEvent(Object.freeze({
        type,
        jobId: job?.id ?? null,
        projectId: job?.projectId ?? null,
        workerId,
        occurredAt: new Date().toISOString(),
        ...extra,
      }));
    } catch {
      // Telemetry must never change the render job's outcome.
    }
  }

  async function processOne() {
    if (stopped) return { status: "stopped" };

    const job = await queue.claim(workerId);
    if (!job) return { status: "idle" };

    const controller = new AbortController();
    active.set(job.id, controller);
    emit("job.claimed", job, { attempt: job.attempts });

    try {
      const reportProgress = async progress => {
        if (controller.signal.aborted) {
          throw new DOMException("Render cancelled", "AbortError");
        }
        const updated = await queue.heartbeat(job.id, workerId, progress);
        emit("job.progress", updated, { progress: updated.progress });
        return updated.progress;
      };

      const output = await processor({
        job: structuredClone(job),
        signal: controller.signal,
        reportProgress,
        workerId,
      });

      if (controller.signal.aborted) {
        throw new DOMException("Render cancelled", "AbortError");
      }

      if (!output || typeof output.outputKey !== "string") {
        throw new RenderWorkerError(
          "Processor must return a durable outputKey.",
          { code: "MISSING_OUTPUT_KEY" }
        );
      }

      const completed = await queue.complete(job.id, workerId, output.outputKey);
      emit("job.completed", completed, { outputKey: completed.outputKey });
      return { status: "completed", job: completed };
    } catch (error) {
      if (isAbort(error) || controller.signal.aborted) {
        const cancelled = await queue.cancel(job.id);
        emit("job.cancelled", cancelled);
        return { status: "cancelled", job: cancelled };
      }

      const failed = await queue.fail(job.id, workerId, error);
      emit("job.failed", failed, {
        retryScheduled: failed.status === "queued",
        errorCode: error?.code ?? "PROCESSOR_FAILED",
      });
      return { status: failed.status, job: failed };
    } finally {
      active.delete(job.id);
    }
  }

  async function cancel(jobId, reason = "Cancelled by operator") {
    const controller = active.get(jobId);
    if (controller) {
      controller.abort(new DOMException(String(reason), "AbortError"));
    }
    const job = await queue.cancel(jobId);
    if (job) emit("job.cancel-requested", job, { reason: String(reason) });
    return job;
  }

  function stop(reason = "Worker shutdown") {
    stopped = true;
    for (const controller of active.values()) {
      controller.abort(new DOMException(String(reason), "AbortError"));
    }
  }

  return Object.freeze({
    processOne,
    cancel,
    stop,
    get activeCount() {
      return active.size;
    },
    get isStopped() {
      return stopped;
    },
  });
}
