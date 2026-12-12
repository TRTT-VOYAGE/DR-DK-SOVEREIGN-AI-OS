/**
 * Pure render-job transition guard.
 *
 * The database queue remains authoritative. This module validates legal
 * transitions, actor permissions, optimistic versions and state invariants
 * before a repository adapter attempts a compare-and-set write.
 */
const STATES = new Set(["queued", "running", "succeeded", "failed", "cancelled"]);
const TERMINAL = new Set(["succeeded", "failed", "cancelled"]);
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const TRANSITIONS = Object.freeze({
  queued: new Set(["running", "cancelled"]),
  running: new Set(["queued", "succeeded", "failed", "cancelled"]),
  failed: new Set(["queued"]),
  succeeded: new Set(),
  cancelled: new Set()
});
export class RenderTransitionError extends Error {
  constructor(message, code = "INVALID_RENDER_TRANSITION") { super(message); this.name = "RenderTransitionError"; this.code = code; }
}
function id(value, label) { if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid."); return value; }
function timestamp(value) { const time = Date.parse(value); if (!Number.isFinite(time)) throw new TypeError("Transition timestamp is invalid."); return new Date(time).toISOString(); }
function assertState(job) {
  if (!job || !STATES.has(job.status)) throw new TypeError("Render job has an unknown state.");
  if (!Number.isSafeInteger(job.version) || job.version < 1) throw new TypeError("Render job version is invalid.");
  if (!Number.isInteger(job.progress) || job.progress < 0 || job.progress > 100) throw new TypeError("Render progress is invalid.");
  if (job.status === "running" && (!job.workerId || !job.leaseUntil)) throw new RenderTransitionError("Running jobs require an active worker lease.", "LEASE_REQUIRED");
  if (job.status !== "running" && (job.workerId != null || job.leaseUntil != null)) throw new RenderTransitionError("Non-running jobs cannot retain a worker lease.", "STALE_LEASE");
  if (job.status === "succeeded" && (job.progress !== 100 || !job.outputKey || !job.manifestHash)) throw new RenderTransitionError("Successful jobs require a complete output and provenance manifest.", "OUTPUT_REQUIRED");
  if (job.status !== "succeeded" && job.outputKey != null) throw new RenderTransitionError("Only successful jobs may expose an output key.", "UNEXPECTED_OUTPUT");
  if (job.status === "failed" && !job.errorCode) throw new RenderTransitionError("Failed jobs require a normalized error code.", "ERROR_CODE_REQUIRED");
  return job;
}
function actorAllowed(from, to, actor) {
  if (to === "running" || (from === "running" && ["queued", "succeeded", "failed"].includes(to))) return actor.type === "worker" || actor.type === "system";
  if (to === "cancelled") return ["owner", "admin", "system", "worker"].includes(actor.type);
  if (from === "failed" && to === "queued") return actor.type === "admin" && actor.explicitRetry === true;
  return false;
}
export function transitionRenderJob(job, command) {
  assertState(job);
  if (!command || typeof command !== "object") throw new TypeError("Transition command is required.");
  const actor = command.actor;
  if (!actor || !["worker", "owner", "admin", "system"].includes(actor.type)) throw new TypeError("Transition actor is invalid.");
  if (command.expectedVersion !== job.version) throw new RenderTransitionError("Render job version changed; reload before retrying.", "VERSION_CONFLICT");
  const target = command.to;
  if (!STATES.has(target) || !TRANSITIONS[job.status].has(target)) {
    throw new RenderTransitionError("Transition from " + job.status + " to " + target + " is not permitted.");
  }
  if (!actorAllowed(job.status, target, actor)) throw new RenderTransitionError("Actor is not authorized for this render transition.", "ACTOR_NOT_AUTHORIZED");
  const at = timestamp(command.at);
  const next = { ...job, status: target, version: job.version + 1, updatedAt: at };
  if (target === "running") {
    next.workerId = id(command.workerId, "Worker id");
    next.leaseUntil = timestamp(command.leaseUntil);
    if (Date.parse(next.leaseUntil) <= Date.parse(at)) throw new RenderTransitionError("Worker lease must expire in the future.", "INVALID_LEASE");
    next.attempts = (job.attempts ?? 0) + 1;
    next.errorCode = null;
  } else {
    next.workerId = null;
    next.leaseUntil = null;
  }
  if (target === "queued") {
    next.progress = 0;
    next.outputKey = null;
    next.manifestHash = null;
    next.errorCode = null;
    next.availableAt = timestamp(command.availableAt ?? at);
  }
  if (target === "succeeded") {
    next.progress = 100;
    next.outputKey = id(command.outputKey, "Output key");
    if (typeof command.manifestHash !== "string" || !/^[a-f0-9]{64}$/.test(command.manifestHash)) {
      throw new RenderTransitionError("Successful transition requires a SHA-256 manifest hash.", "MANIFEST_REQUIRED");
    }
    next.manifestHash = command.manifestHash;
    next.errorCode = null;
  }
  if (target === "failed") {
    next.errorCode = id(command.errorCode, "Error code");
    next.outputKey = null;
    next.manifestHash = null;
  }
  if (target === "cancelled") {
    next.outputKey = null;
    next.manifestHash = null;
  }
  if (TERMINAL.has(target)) next.completedAt = at;
  return Object.freeze(assertState(next));
}
