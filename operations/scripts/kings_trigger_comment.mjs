const OWNER = "TRTT-VOYAGE";
const REPOSITORY = "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS";
const TASK_ID = /^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/;
const ACTIONS = new Set(["inspect", "dry_run", "write_scoped_files", "create_branch", "create_pull_request"]);
export function validateIssueCommentStart(input, { extractQueueRecord } = {}) {
  if (input?.eventName !== "issue_comment") return { ok: false, error: "issue_comment event is required" };
  if (input?.actor !== OWNER) return { ok: false, error: "only the repository owner may start a queued task" };
  if (String(input?.commentBody || "").trim() !== "/king-trigger START") return { ok: false, error: "exact /king-trigger START command is required" };
  const issue = input?.issue;
  if (!issue || issue.pull_request || !Number.isSafeInteger(issue.number) || issue.number < 1) return { ok: false, error: "a durable task issue is required; pull requests are not accepted" };
  if (typeof extractQueueRecord !== "function") return { ok: false, error: "task record parser is unavailable" };
  const record = extractQueueRecord(issue.body);
  if (!record || record.repository !== REPOSITORY || !TASK_ID.test(String(record.task_id || ""))) return { ok: false, error: "issue does not contain a valid TRTT durable task record" };
  if (record.status !== "queued") return { ok: false, error: "only queued tasks can be started" };
  if (!ACTIONS.has(record.requested_action)) return { ok: false, error: "task action is not supported" };
  if (record.requested_action === "inspect" && (!Array.isArray(record.read_scope) || record.read_scope.length === 0)) return { ok: false, error: "inspect task requires a non-empty read_scope" };
  if (["dry_run", "write_scoped_files", "create_pull_request"].includes(record.requested_action) && !record.execution_plan) return { ok: false, error: "task requires an explicit execution_plan" };
  if (["write_scoped_files", "create_branch", "create_pull_request"].includes(record.requested_action) && (!Array.isArray(record.write_scope) || record.write_scope.length === 0)) return { ok: false, error: "write task requires a non-empty write_scope" };
  return { ok: true, record, issueNumber: issue.number };
}
