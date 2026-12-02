import {pathToFileURL} from "node:url";
import {createGitHubRestClient} from "../agent-bridge/github-rest-client.mjs";

export async function runGitHubStagingProbe({env=process.env, fetchImpl=globalThis.fetch}={}) {
  const token=env.TRtt_GITHUB_APP_INSTALLATION_TOKEN || env.TRTT_GITHUB_APP_INSTALLATION_TOKEN;
  const rawIssue=env.TRTT_GITHUB_STAGING_ISSUE_NUMBER;
  if (!token || typeof token!=="string") throw new Error("TRTT_GITHUB_APP_INSTALLATION_TOKEN is required at runtime");
  if (!/^\d+$/.test(String(rawIssue||""))) throw new Error("TRTT_GITHUB_STAGING_ISSUE_NUMBER must be a positive integer");
  const issueNumber=Number(rawIssue);
  if (!Number.isSafeInteger(issueNumber) || issueNumber<1) throw new Error("staging issue number is invalid");
  const client=createGitHubRestClient({token,fetchImpl});
  const issue=await client.getIssue({owner:"TRTT-VOYAGE",repo:"DR-DK-SOVEREIGN-AI-OS",issueNumber});
  if (issue.number!==issueNumber || issue.pull_request || issue.state!=="open") throw new Error("staging probe target is not the expected open Issue");
  return {status:"PASS",repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",issue_number:issue.number,issue_state:issue.state,authenticated_read:true,write_operations:0};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const result=await runGitHubStagingProbe();
    process.stdout.write(JSON.stringify(result,null,2)+"\n");
  } catch (error) {
    process.stderr.write(`STAGING PROBE FAILED: ${error.message}\n`);
    process.exitCode=1;
  }
}
