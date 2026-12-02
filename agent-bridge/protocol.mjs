import {createHmac, timingSafeEqual} from "node:crypto";

export const REPOSITORY = "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS";
export const EVENT_TYPE = "kings.trigger.task.requested";
export const MAX_CLOCK_SKEW_SECONDS = 300;
const TASK_ID = /^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/;
const EVENT_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;
const ALLOWED_ACTIONS = new Set(["inspect", "dry_run", "write_scoped_files", "create_branch", "create_pull_request"]);
const PROTECTED_ACTIONS = new Set(["merge", "delete", "force_push", "production_deploy", "live_publish", "dns_change", "security_account_change", "account_access_change", "billing_payment", "external_distribution"]);

export function signPayload(secret, timestamp, rawBody) {
  return "sha256=" + createHmac("sha256", secret).update(String(timestamp) + "." + rawBody).digest("hex");
}

export function verifySignature({secret, timestamp, signature, rawBody, now = Date.now()}) {
  if (typeof secret !== "string" || secret.length < 32) return {ok:false, reason:"bridge secret is not configured securely"};
  if (!/^\d{10}$/.test(String(timestamp || ""))) return {ok:false, reason:"invalid timestamp"};
  const age = Math.abs(Math.floor(now / 1000) - Number(timestamp));
  if (age > MAX_CLOCK_SKEW_SECONDS) return {ok:false, reason:"event timestamp outside replay window"};
  const expected = signPayload(secret, timestamp, rawBody);
  if (typeof signature !== "string" || !/^sha256=[a-f0-9]{64}$/.test(signature)) return {ok:false, reason:"invalid signature format"};
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return {ok:false, reason:"signature mismatch"};
  return {ok:true};
}

export function validateEvent(event) {
  const errors = [];
  if (!event || typeof event !== "object" || Array.isArray(event)) return ["event must be a JSON object"];
  const allowed = new Set(["event_type", "event_id", "task_id", "repository", "issue_number", "action"]);
  for (const key of Object.keys(event)) if (!allowed.has(key)) errors.push("unexpected event field: " + key);
  if (event.event_type !== EVENT_TYPE) errors.push("unsupported event_type");
  if (typeof event.event_id !== "string" || !EVENT_ID.test(event.event_id)) errors.push("invalid event_id");
  if (typeof event.task_id !== "string" || !TASK_ID.test(event.task_id)) errors.push("invalid task_id");
  if (event.repository !== REPOSITORY) errors.push("repository is outside the Agent Bridge allowlist");
  if (!Number.isSafeInteger(event.issue_number) || event.issue_number < 1) errors.push("issue_number must be a positive integer");
  if (event.action !== "START" && event.action !== "CONTINUE" && event.action !== "VERIFY") errors.push("unsupported trigger action");
  return errors;
}

function safeScope(paths) {
  if (!Array.isArray(paths)) return false;
  return paths.every(path => typeof path === "string" && path.length > 0 && path.length <= 240 &&
    !path.startsWith("/") && !path.includes("\\") &&
    path.split("/").every(part => part && part !== "." && part !== ".."));
}

export function validateQueuedTask(task, event) {
  const errors = [];
  if (!task || typeof task !== "object") return ["durable task record not found"];
  if (task.task_id !== event.task_id) errors.push("task ID does not match durable task record");
  if (task.repository !== REPOSITORY) errors.push("task repository is outside the Agent Bridge allowlist");
  if (!["queued", "in_progress", "checkpoint_pending"].includes(task.status)) errors.push("task status is not executable");
  if (!ALLOWED_ACTIONS.has(task.requested_action) || PROTECTED_ACTIONS.has(task.requested_action)) errors.push("requested action is not permitted by Phase 4");
  if (!["low", "moderate", "high"].includes(task.risk_tier)) errors.push("task risk tier is invalid");
  if (task.risk_tier === "high" && task.approval_required !== true) errors.push("high-risk task is missing approval gate");
  if (task.approval_required === true && (task.approval_status !== "approved" || typeof task.approval_evidence !== "string" || !task.approval_evidence.startsWith("https://"))) errors.push("required owner approval evidence is missing");
  if (task.approval_required === false && task.approval_status !== "not_required") errors.push("unexpected approval status without an approval gate");
  if (!safeScope(task.read_scope) || !safeScope(task.write_scope)) errors.push("task path scope is invalid");
  if (["write_scoped_files", "create_branch", "create_pull_request"].includes(task.requested_action) && (!Array.isArray(task.write_scope) || task.write_scope.length === 0)) errors.push("write actions require a non-empty write_scope");
  if (task.branch && (!/^feature\/[A-Za-z0-9._/-]+$/.test(task.branch) || task.branch.split("/").some(part => !part || part === "." || part === ".."))) errors.push("task branch must use a safe feature/* path");
  if (event.action === "VERIFY" && !["inspect", "dry_run"].includes(task.requested_action)) errors.push("VERIFY events may only run inspect or dry_run tasks");
  if (Number.isSafeInteger(task.issue_number) && task.issue_number !== event.issue_number) errors.push("issue number does not match durable task record");
  return errors;
}
