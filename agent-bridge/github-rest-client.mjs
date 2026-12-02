import {REPOSITORY} from "./protocol.mjs";

const [OWNER, REPO] = REPOSITORY.split("/");
const API_ROOT = "https://api.github.com";

/**
 * Minimal read-only GitHub REST adapter for durable task Issue retrieval.
 * Inject a short-lived, least-privilege GitHub App installation token at runtime.
 * Never log or persist the token. This client exposes no write operations.
 */
export function createGitHubRestClient({token, fetchImpl = globalThis.fetch}) {
  if (typeof token !== "string" || token.trim().length < 20) throw new Error("a runtime-injected GitHub installation token is required");
  if (typeof fetchImpl !== "function") throw new Error("fetch implementation is required");

  return {
    async getIssue({owner, repo, issueNumber}) {
      if (owner !== OWNER || repo !== REPO) throw new Error("GitHub REST adapter is restricted to the configured repository");
      if (!Number.isSafeInteger(issueNumber) || issueNumber < 1) throw new Error("issue number must be a positive integer");

      const response = await fetchImpl(`${API_ROOT}/repos/${OWNER}/${REPO}/issues/${issueNumber}`, {
        method: "GET",
        headers: {
          "accept": "application/vnd.github+json",
          "authorization": `Bearer ${token}`,
          "x-github-api-version": "2022-11-28"
        },
        redirect: "error"
      });
      if (!response || typeof response.ok !== "boolean") throw new Error("GitHub REST transport returned an invalid response");
      if (!response.ok) {
        const status = Number.isInteger(response.status) ? response.status : 0;
        const error = new Error(status === 404 ? "GitHub task Issue not found" : status === 401 || status === 403 ? "GitHub authentication or permission check failed" : `GitHub REST request failed with status ${status}`);
        error.statusCode = status;
        throw error;
      }
      const issue = await response.json();
      if (!issue || typeof issue !== "object" || Array.isArray(issue)) throw new Error("GitHub REST response did not contain an Issue object");
      return issue;
    }
  };
}
