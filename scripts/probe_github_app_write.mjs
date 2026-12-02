const API = "https://api.github.com";
const OWNER = "TRTT-VOYAGE";
const REPO = "DR-DK-SOVEREIGN-AI-OS";
const token = process.env.TRTT_GITHUB_APP_INSTALLATION_TOKEN;
const runId = process.env.GITHUB_RUN_ID;
if (!token || !/^[0-9]+$/.test(runId || "")) throw new Error("Missing scoped installation token or workflow run ID");
if (process.env.CONFIRM_WRITE_PROBE !== "RUN_WRITE_PROBE") throw new Error("Explicit RUN_WRITE_PROBE confirmation is required");

async function api(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: {
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      authorization: "Bearer " + token,
      ...(options.body ? {"content-type":"application/json"} : {}),
      ...(options.headers || {})
    }
  });
  const body = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("GitHub API " + response.status + " for " + path + ": " + JSON.stringify(body).slice(0, 500));
  return body;
}

const permissions = await api("/repos/" + OWNER + "/" + REPO);
if (permissions.full_name !== OWNER + "/" + REPO) throw new Error("Unexpected repository identity");
const main = await api("/repos/" + OWNER + "/" + REPO + "/git/ref/heads/main");
const branch = "feature/kings-trigger-app-write-probe-" + runId;
await api("/repos/" + OWNER + "/" + REPO + "/git/refs", {
  method:"POST",
  body:JSON.stringify({ref:"refs/heads/" + branch, sha:main.object.sha})
});
const path = ".kings-trigger-probes/write-capability-" + runId + ".md";
const content = [
  "# KING GitHub App write-capability probe",
  "",
  "- Result: staging write operation completed by the scoped GitHub App installation token.",
  "- Workflow run: " + runId,
  "- Repository: " + OWNER + "/" + REPO,
  "- Branch: " + branch,
  "- Scope: one repository; feature branch only; no main-branch write.",
  "- This file is a non-secret audit artifact. Do not delete without owner approval.",
  ""
].join("\n");
await api("/repos/" + OWNER + "/" + REPO + "/contents/" + path, {
  method:"PUT",
  body:JSON.stringify({
    message:"test(kings-trigger): verify scoped GitHub App contents write",
    content:btoa(unescape(encodeURIComponent(content))),
    branch
  })
});
const pr = await api("/repos/" + OWNER + "/" + REPO + "/pulls", {
  method:"POST",
  body:JSON.stringify({
    title:"KING staging probe — scoped GitHub App write capability",
    body:[
      "## Purpose",
      "Verify the GitHub App installation token can create a feature branch, write one non-secret audit artifact, and open a pull request.",
      "",
      "## Safety",
      "- Repository is allowlisted to TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS.",
      "- Branch is feature/* and was created from main.",
      "- No main-branch write, merge, deletion, deployment, or publication was performed.",
      "- Probe artifact is intentionally retained for audit; do not delete without owner approval.",
      "",
      "Workflow run: " + runId
    ].join("\n"),
    head:branch,
    base:"main",
    maintainer_can_modify:false
  })
});
if (!pr.html_url || pr.base?.ref !== "main" || pr.head?.ref !== branch) throw new Error("PR response did not match the expected feature branch and main base");
console.log("PASS: scoped GitHub App created feature branch, wrote audit artifact, and opened " + pr.html_url);
