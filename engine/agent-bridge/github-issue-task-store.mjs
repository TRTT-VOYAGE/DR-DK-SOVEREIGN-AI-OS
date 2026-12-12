import {REPOSITORY} from "./protocol.mjs";

const [OWNER, REPO] = REPOSITORY.split("/");
const START = "<!-- TRTT_TASK_STATE_V1_START -->";
const END = "<!-- TRTT_TASK_STATE_V1_END -->";

function parseIssueRecord(body) {
  const text = String(body || "");
  const start = text.indexOf(START);
  const end = text.indexOf(END);
  if (start < 0 || end <= start) throw new Error("durable task marker block is missing");
  const block = text.slice(start + START.length, end);
  const match = block.match(/\`\`\`json\s*([\s\S]*?)\s*\`\`\`/);
  if (!match) throw new Error("durable task JSON block is missing");
  let record;
  try { record = JSON.parse(match[1]); }
  catch { throw new Error("durable task JSON is malformed"); }
  if (!record || typeof record !== "object" || Array.isArray(record)) throw new Error("durable task record must be an object");
  return record;
}

/**
 * GitHub Issue-backed task store. The GitHub client is injected so the caller
 * controls credentials and transport. The adapter never accepts arbitrary
 * repository names or URLs from the event payload.
 */
export function createGitHubIssueTaskStore({github}) {
  if (!github || typeof github.getIssue !== "function") throw new Error("github.getIssue adapter is required");

  return {
    async getTask({repository, issueNumber, taskId}) {
      if (repository !== REPOSITORY) throw new Error("repository is outside the task-store allowlist");
      if (!Number.isSafeInteger(issueNumber) || issueNumber < 1) throw new Error("issue number must be a positive integer");
      if (typeof taskId !== "string" || !/^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/.test(taskId)) throw new Error("task ID is invalid");

      const issue = await github.getIssue({owner:OWNER, repo:REPO, issueNumber});
      if (!issue || typeof issue !== "object") throw new Error("GitHub returned no issue");
      if (issue.pull_request) throw new Error("pull requests cannot be used as task records");
      if (issue.number !== issueNumber) throw new Error("GitHub issue number does not match request");
      if (issue.state !== "open") throw new Error("durable task issue is not open");
      const expectedUrl = `https://github.com/${REPOSITORY}/issues/${issueNumber}`;
      if (issue.html_url !== expectedUrl) throw new Error("GitHub issue URL does not match the allowlisted repository");
      const record = parseIssueRecord(issue.body);
      if (record.schema_version !== "1.0") throw new Error("unsupported durable task schema version");
      if (record.repository !== REPOSITORY) throw new Error("durable task repository does not match allowlist");
      if (record.task_id !== taskId) throw new Error("durable task ID does not match event");
      return {...record, issue_number:issueNumber, issue_url:expectedUrl};
    }
  };
}
