import {createAgentBridgeServer} from "./server.mjs";
import {createGitHubIssueTaskStore} from "./github-issue-task-store.mjs";
import {createFileEventStore} from "./file-event-store.mjs";
import {createGitHubRestClient} from "./github-rest-client.mjs";

/**
 * Composition root for a single-host staging deployment.
 * Secrets, GitHub transport and the approved runtime are injected by the host;
 * no credentials or runtime implementation are bundled in this repository.
 */
export function createConfiguredAgentBridgeServer({secret, journalPath, github, runtime, clock}) {
  if (typeof secret !== "string" || secret.length < 32) throw new Error("a bridge secret of at least 32 characters must be injected");
  if (typeof journalPath !== "string" || !journalPath.trim()) throw new Error("a persistent event journal path must be injected");
  if (!github || typeof github.getIssue !== "function") throw new Error("an allowlisted GitHub client adapter must be injected");
  if (!runtime || typeof runtime.execute !== "function") throw new Error("an approved agent runtime adapter must be injected");

  const taskStore = createGitHubIssueTaskStore({github});
  const eventStore = createFileEventStore({filePath:journalPath});
  return createAgentBridgeServer({secret, taskStore, eventStore, runtime, ...(clock ? {clock} : {})});
}


/**
 * Convenience composition using the built-in read-only GitHub REST adapter.
 * The caller supplies a short-lived GitHub App installation token at runtime.
 */
export function createGitHubBackedAgentBridgeServer({secret, journalPath, githubToken, fetchImpl, runtime, clock}) {
  const github = createGitHubRestClient({token:githubToken, ...(fetchImpl ? {fetchImpl} : {})});
  return createConfiguredAgentBridgeServer({secret, journalPath, github, runtime, ...(clock ? {clock} : {})});
}
