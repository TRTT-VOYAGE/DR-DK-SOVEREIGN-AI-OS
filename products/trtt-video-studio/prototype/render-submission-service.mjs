/**
 * Render submission orchestration.
 *
 * Coordinates trusted admission, idempotent queue insertion, quota reservation
 * and compensation. The queue is the durable source of job state; this service
 * does not claim that a queued render has started or completed.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const KEY = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,199}$/;
export class RenderSubmissionError extends Error {
  constructor(message, code = "RENDER_SUBMISSION_ERROR", options = {}) {
    super(message, options);
    this.name = "RenderSubmissionError";
    this.code = code;
  }
}
function requiredId(value, label, pattern = ID) {
  if (typeof value !== "string" || !pattern.test(value)) throw new TypeError(label + " is invalid.");
  return value;
}
function requireMethods(target, names, label) {
  if (!target || names.some(name => typeof target[name] !== "function")) throw new TypeError(label + " adapter is incomplete.");
}
function clone(value) { return structuredClone(value); }
export function createRenderSubmissionService({ admission, queue, projectResolver, idFactory, clock = () => Date.now(), onEvent = () => {} } = {}) {
  requireMethods(admission, ["reserve", "release"], "Render admission");
  requireMethods(queue, ["enqueue", "get"], "Render queue");
  if (typeof projectResolver !== "function" || typeof idFactory !== "function" || typeof clock !== "function" || typeof onEvent !== "function") {
    throw new TypeError("Project resolver, id factory, clock and event sink are required.");
  }
  function emit(type, fields = {}) {
    try { onEvent(Object.freeze({ type, occurredAt: new Date(clock()).toISOString(), ...fields })); } catch { /* telemetry is non-authoritative */ }
  }
  async function submit({ principal, projectId, idempotencyKey, timelineRevision, renderRequest }) {
    if (!principal || principal.verified !== true || typeof principal.tenantId !== "string" || typeof principal.subject !== "string") {
      throw new RenderSubmissionError("Verified identity principal required.", "UNAUTHENTICATED");
    }
    const project = requiredId(projectId, "Project id");
    const key = requiredId(idempotencyKey, "Idempotency key", KEY);
    if (!Number.isSafeInteger(timelineRevision) || timelineRevision < 1) throw new TypeError("Timeline revision is invalid.");
    const projectRecord = await projectResolver({ principal, projectId: project, action: "render:create" });
    if (!projectRecord || projectRecord.tenantId !== principal.tenantId || projectRecord.id !== project) {
      throw new RenderSubmissionError("Project is not accessible to this tenant.", "PROJECT_NOT_FOUND");
    }
    const reservation = await admission.reserve({
      principal, projectId: project,
      request: { ...clone(renderRequest), sourceBytes: renderRequest?.sourceBytes }
    });
    const jobId = requiredId(idFactory(), "Generated render job id");
    const payload = {
      timelineRevision,
      timeline: clone(renderRequest?.timeline ?? {}),
      output: clone(renderRequest?.output ?? {}),
      reservationId: reservation.reservationId,
      admission: {
        plan: reservation.plan,
        complexityUnits: reservation.resources.complexityUnits,
        estimatedOutputBytes: reservation.resources.estimatedOutputBytes
      }
    };
    try {
      const job = await queue.enqueue({
        id: jobId, projectId: project, idempotencyKey: key, payload
      });
      if (!job || job.tenantId !== principal.tenantId || job.projectId !== project) {
        throw new RenderSubmissionError("Render queue returned a cross-tenant or malformed job.", "QUEUE_RESPONSE_INVALID");
      }
      emit("render.submitted", { tenantId: principal.tenantId, projectId: project, jobId: job.id, idempotent: job.id !== jobId });
      return Object.freeze({ job: clone(job), reservationId: reservation.reservationId });
    } catch (error) {
      try {
        await admission.release({ principal, reservationId: reservation.reservationId, reason: "enqueue_failed" });
      } catch (releaseError) {
        throw new RenderSubmissionError("Render enqueue failed and quota compensation also failed.", "COMPENSATION_FAILED", {
          cause: new AggregateError([error, releaseError])
        });
      }
      throw error;
    }
  }
  async function get({ principal, jobId }) {
    if (!principal || principal.verified !== true || typeof principal.tenantId !== "string") {
      throw new RenderSubmissionError("Verified identity principal required.", "UNAUTHENTICATED");
    }
    const id = requiredId(jobId, "Render job id");
    const job = await queue.get(id);
    if (!job || job.tenantId !== principal.tenantId) return null;
    return clone(job);
  }
  return Object.freeze({ submit, get });
}
