import {REPOSITORY, EVENT_TYPE} from "./protocol.mjs";

const EVENT_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;
const TASK_STATUSES = new Set(["proposed","queued","in_progress","checkpoint_pending","waiting_for_owner","blocked","pr_open","completed","cancelled"]);
const RISK_TIERS = new Set(["low","moderate","high"]);
const ACTIONS = new Set(["inspect","dry_run","write_scoped_files","create_branch","create_pull_request","merge","delete","force_push","production_deploy","live_publish","dns_change","security_account_change","account_access_change","billing_payment","external_distribution"]);
const APPROVAL_STATUSES = new Set(["not_required","pending","approved","rejected","expired","revoked"]);

const UPSERT_TASK = `
INSERT INTO tasks (
  task_id, issue_number, repository, title, owner_brief, macro_stage, trigger_id,
  status, risk_tier, requested_action, read_scope_json, write_scope_json, branch,
  head_sha, pull_request_url, approval_required, approval_status,
  completed_steps_json, acceptance_checks_json, next_step, stop_condition,
  idempotency_key, record_json, created_at, updated_at, last_verified_at
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(task_id) DO UPDATE SET
  issue_number=excluded.issue_number,
  repository=excluded.repository,
  title=excluded.title,
  owner_brief=excluded.owner_brief,
  macro_stage=excluded.macro_stage,
  trigger_id=excluded.trigger_id,
  status=excluded.status,
  risk_tier=excluded.risk_tier,
  requested_action=excluded.requested_action,
  read_scope_json=excluded.read_scope_json,
  write_scope_json=excluded.write_scope_json,
  branch=excluded.branch,
  head_sha=excluded.head_sha,
  pull_request_url=excluded.pull_request_url,
  approval_required=excluded.approval_required,
  approval_status=excluded.approval_status,
  completed_steps_json=excluded.completed_steps_json,
  acceptance_checks_json=excluded.acceptance_checks_json,
  next_step=excluded.next_step,
  stop_condition=excluded.stop_condition,
  record_json=excluded.record_json,
  updated_at=excluded.updated_at,
  last_verified_at=excluded.last_verified_at
WHERE tasks.idempotency_key=excluded.idempotency_key
RETURNING task_id
`;

const INSERT_EVENT = `
INSERT INTO events (event_id, task_id, event_type, action, payload_json, received_at)
SELECT ?, ?, ?, ?, ?, ?
WHERE EXISTS (
  SELECT 1 FROM tasks WHERE task_id=? AND idempotency_key=?
)
ON CONFLICT(event_id) DO NOTHING
RETURNING event_id
`;

const INSERT_ATTEMPT = `
INSERT INTO execution_attempts (event_id, task_id, attempt_number, status, started_at)
SELECT ?, ?, COALESCE(MAX(attempt_number), 0) + 1, 'claimed', ?
FROM execution_attempts
WHERE event_id=?
HAVING NOT EXISTS (
  SELECT 1 FROM execution_attempts
  WHERE event_id=? AND status IN ('claimed','completed')
)
AND EXISTS (
  SELECT 1 FROM events
  WHERE event_id=? AND task_id=? AND event_type=? AND action=? AND payload_json=?
)
RETURNING attempt_id, attempt_number
`;

function json(value, label) {
  try { return JSON.stringify(value); }
  catch { throw new Error(label + " must be JSON serializable"); }
}

function taskValues(task) {
  if (!task || typeof task !== "object" || Array.isArray(task)) throw new Error("a durable task record is required");
  if (task.repository !== REPOSITORY) throw new Error("task repository is outside the D1 adapter allowlist");
  if (typeof task.task_id !== "string" || !/^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/.test(task.task_id)) throw new Error("task ID is invalid");
  if (!Number.isSafeInteger(task.issue_number) || task.issue_number < 1) throw new Error("task issue_number is required");
  if (typeof task.title !== "string" || !task.title.trim() || task.title.length > 160) throw new Error("task title is invalid");
  if (typeof task.owner_brief !== "string" || !task.owner_brief.trim() || task.owner_brief.length > 4000) throw new Error("task owner_brief is invalid");
  if (!Number.isSafeInteger(task.macro_stage) || task.macro_stage < 1 || task.macro_stage > 6) throw new Error("task macro_stage is invalid");
  if (!Number.isSafeInteger(task.trigger_id) || task.trigger_id < 1 || task.trigger_id > 100) throw new Error("task trigger_id is invalid");
  if (!TASK_STATUSES.has(task.status) || !RISK_TIERS.has(task.risk_tier) || !ACTIONS.has(task.requested_action)) throw new Error("task lifecycle or action fields are invalid");
  if (typeof task.approval_required !== "boolean" || !APPROVAL_STATUSES.has(task.approval_status)) throw new Error("task approval fields are invalid");
  if (task.approval_required === false && task.approval_status !== "not_required") throw new Error("task approval status is inconsistent");
  if (task.risk_tier === "high" && task.approval_required !== true) throw new Error("high-risk task requires approval");
  if (!Array.isArray(task.read_scope) || !Array.isArray(task.write_scope) || !Array.isArray(task.completed_steps) || !Array.isArray(task.acceptance_checks)) throw new Error("task JSON collection fields are invalid");
  if (typeof task.idempotency_key !== "string" || task.idempotency_key.length < 8 || task.idempotency_key.length > 128) throw new Error("task idempotency key is invalid");
  if (typeof task.stop_condition !== "string" || !task.stop_condition.trim()) throw new Error("task stop_condition is required");
  if (typeof task.created_at !== "string" || typeof task.updated_at !== "string") throw new Error("task timestamps are required");
  const headSha = task.head_sha ?? null;
  if (headSha !== null && (typeof headSha !== "string" || !/^[0-9a-f]{40}$/.test(headSha))) throw new Error("task head_sha is invalid");
  const branch = task.branch ?? null;
  if (branch !== null && (typeof branch !== "string" || !/^feature\/[A-Za-z0-9._/-]+$/.test(branch))) throw new Error("task branch must use feature/*");
  return [
    task.task_id, task.issue_number, REPOSITORY, task.title, task.owner_brief,
    task.macro_stage, task.trigger_id, task.status, task.risk_tier, task.requested_action,
    json(task.read_scope,"read_scope"), json(task.write_scope,"write_scope"), branch,
    headSha, task.pull_request_url ?? null, task.approval_required ? 1 : 0,
    task.approval_status, json(task.completed_steps,"completed_steps"),
    json(task.acceptance_checks,"acceptance_checks"), task.next_step ?? null,
    task.stop_condition, task.idempotency_key, json(task,"task record"),
    task.created_at, task.updated_at, task.last_verified_at ?? null
  ];
}

function rowsOf(result) {
  return Array.isArray(result?.results) ? result.results : [];
}

function statement(db, sql, values) {
  if (!db || typeof db.prepare !== "function") throw new Error("Cloudflare D1 database binding is required");
  const prepared = db.prepare(sql);
  if (!prepared || typeof prepared.bind !== "function") throw new Error("D1 prepare() did not return a bindable statement");
  return prepared.bind(...values);
}

async function first(db, sql, values) {
  const prepared = statement(db, sql, values);
  if (typeof prepared.first === "function") return prepared.first();
  if (typeof prepared.all === "function") return rowsOf(await prepared.all())[0] ?? null;
  throw new Error("D1 statement must support first() or all()");
}

function safeSummary(value, fallback) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fallback;
  const candidate = value.result_status;
  return typeof candidate === "string" ? candidate.slice(0,160) : fallback;
}

/**
 * Cloudflare D1 event store. All claim steps run in one D1 batch transaction:
 * task snapshot upsert, immutable event insert, and conditional attempt claim.
 * Requires the six-table schema documented in Phase 4. No secrets are stored.
 */
export function createD1EventStore({db, clock = () => new Date().toISOString()}) {
  if (!db || typeof db.prepare !== "function" || typeof db.batch !== "function") {
    throw new Error("a Cloudflare D1 binding with prepare() and batch() is required");
  }
  if (typeof clock !== "function") throw new Error("clock must be a function");

  return {
    async claim(eventId, context = {}) {
      if (typeof eventId !== "string" || !EVENT_ID.test(eventId)) throw new Error("invalid event ID");
      const event = context.event;
      const task = context.task;
      if (!event || event.event_id !== eventId || event.event_type !== EVENT_TYPE) throw new Error("matching validated event context is required");
      if (event.repository !== REPOSITORY || !Number.isSafeInteger(event.issue_number) || event.issue_number < 1 ||
          !["START","CONTINUE","VERIFY"].includes(event.action)) throw new Error("event target or action is outside the D1 adapter allowlist");
      if (!task || task.task_id !== event.task_id || task.issue_number !== event.issue_number) throw new Error("matching durable task context is required");
      const values = taskValues(task);
      const payload = json(event,"event payload");
      const receivedAt = clock();

      const batch = await db.batch([
        statement(db, UPSERT_TASK, values),
        statement(db, INSERT_EVENT, [
          event.event_id, event.task_id, event.event_type, event.action, payload, receivedAt,
          task.task_id, task.idempotency_key
        ]),
        statement(db, INSERT_ATTEMPT, [
          event.event_id, event.task_id, receivedAt, event.event_id, event.event_id,
          event.event_id, event.task_id, event.event_type, event.action, payload
        ])
      ]);

      if (!rowsOf(batch?.[0]).length) throw new Error("D1 task ID conflicts with an existing idempotency key");
      if (rowsOf(batch?.[2]).length) return "claimed";

      const storedEvent = await first(db,
        "SELECT event_id, task_id, event_type, action, payload_json FROM events WHERE event_id=?",
        [event.event_id]
      );
      if (!storedEvent || storedEvent.task_id !== event.task_id ||
          storedEvent.event_type !== event.event_type || storedEvent.action !== event.action ||
          storedEvent.payload_json !== payload) {
        throw new Error("event ID is already bound to a different event payload");
      }
      const latest = await first(db,
        "SELECT status, attempt_number FROM execution_attempts WHERE event_id=? ORDER BY attempt_number DESC LIMIT 1",
        [event.event_id]
      );
      if (latest?.status === "completed") return "completed";
      if (latest?.status === "claimed") return "in_progress";
      throw new Error("D1 did not create an execution attempt; inspect event and task records");
    },

    async getAttempt(eventId, attemptNumber) {
      if (typeof eventId !== "string" || !EVENT_ID.test(eventId)) throw new Error("invalid event ID");
      if (!Number.isSafeInteger(attemptNumber) || attemptNumber < 1) throw new Error("invalid attempt number");
      return first(db, `
        SELECT task_id, attempt_number, status
        FROM execution_attempts
        WHERE event_id=? AND attempt_number=?
        LIMIT 1
      `, [eventId, attemptNumber]);
    },

    async getActiveAttempt(eventId) {
      if (typeof eventId !== "string" || !EVENT_ID.test(eventId)) throw new Error("invalid event ID");
      return first(db, `
        SELECT task_id, attempt_number, status
        FROM execution_attempts
        WHERE event_id=? AND status='claimed'
        ORDER BY attempt_number DESC LIMIT 1
      `, [eventId]);
    },

    async complete(eventId, details = {}) {
      if (typeof eventId !== "string" || !EVENT_ID.test(eventId)) throw new Error("invalid event ID");
      if (typeof details.task_id !== "string" || !Number.isSafeInteger(details.attempt_number) || details.attempt_number < 1) {
        throw new Error("task ID and attempt number are required to complete an execution");
      }
      const result = await statement(db, `
        UPDATE execution_attempts
        SET status='completed', finished_at=?, output_summary=?
        WHERE event_id=? AND task_id=? AND attempt_number=? AND status='claimed'
        RETURNING attempt_id
      `, [clock(), safeSummary(details,"completed"), eventId, details.task_id, details.attempt_number]).all();
      if (!rowsOf(result).length) throw new Error("the specified execution attempt is not active");
      return "completed";
    },

    async fail(eventId, reason = "execution_failed", attemptNumber) {
      if (typeof eventId !== "string" || !EVENT_ID.test(eventId)) throw new Error("invalid event ID");
      if (!Number.isSafeInteger(attemptNumber) || attemptNumber < 1) throw new Error("attempt number is required to fail an execution");
      const safeReason = String(reason).replace(/[^A-Za-z0-9_.:-]/g,"_").slice(0,160) || "execution_failed";
      const result = await statement(db, `
        UPDATE execution_attempts
        SET status='failed', finished_at=?, error_code=?, output_summary=?
        WHERE event_id=? AND attempt_number=? AND status='claimed'
        RETURNING attempt_id
      `, [clock(), safeReason, safeReason, eventId, attemptNumber]).all();
      if (!rowsOf(result).length) throw new Error("the specified execution attempt is not active");
      return "failed";
    }
  };
}
