/**
 * Render cancellation coordinator.
 *
 * Cancellation is idempotent and multi-stage: persist intent, signal the
 * active worker, transition the queue, clean staging outputs and release
 * capacity reservations. Failures are reported as retryable cleanup work.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
export class RenderCancellationError extends Error {
  constructor(message, code = "RENDER_CANCELLATION_ERROR", options = {}) { super(message, options); this.name = "RenderCancellationError"; this.code = code; }
}
function id(value, label) { if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid."); return value; }
function requireMethods(target, methods, label) { if (!target || methods.some(name => typeof target[name] !== "function")) throw new TypeError(label + " adapter is incomplete."); }
export function createRenderCancellationCoordinator({ repository, queue, workerRegistry, storage, admission, clock = () => Date.now(), onEvent = () => {} } = {}) {
  requireMethods(repository, ["get", "requestCancellation", "finishCancellation"], "Cancellation repository");
  requireMethods(queue, ["cancel"], "Render queue");
  requireMethods(workerRegistry, ["signalCancel"], "Worker registry");
  requireMethods(storage, ["deleteObject"], "Private staging storage");
  requireMethods(admission, ["release"], "Render admission");
  if (typeof clock !== "function" || typeof onEvent !== "function") throw new TypeError("clock and onEvent are required.");
  function emit(type, job, extra = {}) { try { onEvent(Object.freeze({ type, jobId: job?.id ?? null, occurredAt: new Date(clock()).toISOString(), ...extra })); } catch { /* telemetry is non-authoritative */ } }
  async function cancel({ principal, jobId, reason = "owner_requested" }) {
    if (!principal || principal.verified !== true || typeof principal.tenantId !== "string") throw new RenderCancellationError("Verified tenant principal required.", "UNAUTHENTICATED");
    const idValue = id(jobId, "Job id");
    const job = await repository.get({ tenantId: principal.tenantId, jobId: idValue });
    if (!job || job.tenantId !== principal.tenantId) return Object.freeze({ status: "not_found", jobId: idValue });
    if (!["owner", "admin"].includes(principal.role) && job.subject !== principal.subject) {
      throw new RenderCancellationError("Only the job owner or tenant administrator may cancel this render.", "FORBIDDEN");
    }
    if (["succeeded", "failed", "cancelled"].includes(job.status)) return Object.freeze({ status: job.status, jobId: idValue, idempotent: true });
    const requested = await repository.requestCancellation({
      tenantId: principal.tenantId, jobId: idValue,
      requestedBy: principal.subject, reason: String(reason).replace(/[^A-Za-z0-9_. -]/g, "").slice(0, 80),
      requestedAt: new Date(clock()).toISOString(), expectedVersion: job.version
    });
    if (!requested) return Object.freeze({ status: "conflict", jobId: idValue });
    const failures = [];
    if (job.workerId) {
      try { await workerRegistry.signalCancel({ workerId: job.workerId, jobId: idValue, reason: "owner_requested" }); }
      catch (error) { failures.push({ stage: "worker_signal", code: error?.code ?? "WORKER_SIGNAL_FAILED" }); }
    }
    let cancelled;
    try { cancelled = await queue.cancel(idValue); }
    catch (error) { failures.push({ stage: "queue_cancel", code: error?.code ?? "QUEUE_CANCEL_FAILED" }); }
    if (job.stagingKey) {
      try { await storage.deleteObject({ key: job.stagingKey }); }
      catch (error) { failures.push({ stage: "staging_cleanup", code: error?.code ?? "STAGING_CLEANUP_FAILED" }); }
    }
    if (job.reservationId) {
      try { await admission.release({ principal, reservationId: job.reservationId, reason: "render_cancelled" }); }
      catch (error) { failures.push({ stage: "capacity_release", code: error?.code ?? "CAPACITY_RELEASE_FAILED" }); }
    }
    try {
      await repository.finishCancellation({
        tenantId: principal.tenantId, jobId: idValue,
        status: failures.length ? "cleanup_pending" : "cancelled",
        completedAt: new Date(clock()).toISOString(), failures
      });
    } catch (error) { failures.push({ stage: "finalize", code: error?.code ?? "CANCELLATION_FINALIZE_FAILED" }); }
    emit(failures.length ? "render.cancellation_cleanup_pending" : "render.cancelled", job, { failureCount: failures.length });
    return Object.freeze({
      status: failures.length ? "cleanup_pending" : (cancelled?.status ?? "cancelled"),
      jobId: idValue, failures: Object.freeze(failures.map(item => Object.freeze(item)))
    });
  }
  return Object.freeze({ cancel });
}
