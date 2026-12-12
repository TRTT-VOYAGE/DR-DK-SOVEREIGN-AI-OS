import {appendFile, writeFile} from "node:fs/promises";

const API_VERSION = "2022-11-28";
const PAGE_SIZE = 100;
const MAX_PAGES = 30;

export async function fetchOwnerRepositories({owner, token, fetchImpl = globalThis.fetch, maxPages = MAX_PAGES}) {
  if (typeof owner !== "string" || !/^[A-Za-z0-9-]+$/.test(owner)) throw new Error("OWNER must be a GitHub account name");
  if (typeof token !== "string" || token.trim().length < 10) throw new Error("GH_TOKEN is required");
  if (typeof fetchImpl !== "function") throw new Error("fetch implementation is required");
  if (!Number.isSafeInteger(maxPages) || maxPages < 1 || maxPages > MAX_PAGES) throw new Error("maxPages is outside the safe limit");

  const repositories = [];
  for (let page = 1; page <= maxPages; page++) {
    const url = `https://api.github.com/users/${owner}/repos?type=owner&sort=created&direction=asc&per_page=${PAGE_SIZE}&page=${page}`;
    const response = await fetchImpl(url, {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": API_VERSION
      }
    });
    if (!response || typeof response.ok !== "boolean") throw new Error("GitHub API returned an invalid response");
    if (!response.ok) {
      const status = Number.isInteger(response.status) ? response.status : 0;
      throw new Error(`GitHub API returned ${status} on repository page ${page}`);
    }
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error(`GitHub API page ${page} was not an array`);
    for (const row of rows) {
      if (!row || typeof row !== "object" || typeof row.full_name !== "string" || !row.full_name.startsWith(owner + "/")) {
        throw new Error(`GitHub API page ${page} contained an invalid or out-of-scope repository`);
      }
    }
    repositories.push(...rows);
    if (rows.length < PAGE_SIZE) return repositories;
  }
  throw new Error(`Safety stop: repository pagination exceeded ${maxPages} pages`);
}

export function buildInventoryReport(rows, owner, generatedAt = new Date().toISOString(), tokenSource = "unspecified") {
  if (!Array.isArray(rows)) throw new Error("repository rows must be an array");
  if (typeof owner !== "string" || !/^[A-Za-z0-9-]+$/.test(owner)) throw new Error("owner is invalid");
  const repositories = rows.map(row => {
    if (!row || typeof row.full_name !== "string" || !row.full_name.startsWith(owner + "/")) {
      throw new Error("repository is outside the requested owner scope");
    }
    const fork = typeof row.fork === "boolean" ? row.fork : null;
    return {
      name: row.name || row.full_name.split("/").pop(),
      full_name: row.full_name,
      html_url: row.html_url || `https://github.com/${row.full_name}`,
      visibility: row.visibility || (row.private ? "private" : "public"),
      default_branch: row.default_branch || null,
      archived: Boolean(row.archived),
      fork,
      parent: row.parent?.full_name || null,
      pushed_at: row.pushed_at || null,
      updated_at: row.updated_at || null,
      license_spdx: row.license?.spdx_id || null,
      topics: Array.isArray(row.topics) ? row.topics : [],
      classification: fork === true ? "FORK" : fork === false ? "FIRST_PARTY_CANDIDATE" : "UNKNOWN",
      authorship_verified: false
    };
  }).sort((a, b) => a.full_name.localeCompare(b.full_name));

  const counts = {
    total_returned: repositories.length,
    public: repositories.filter(row => row.visibility === "public").length,
    private: repositories.filter(row => row.visibility === "private").length,
    forks: repositories.filter(row => row.fork === true).length,
    first_party_candidates: repositories.filter(row => row.fork === false).length,
    unknown_fork_status: repositories.filter(row => row.fork === null).length,
    archived: repositories.filter(row => row.archived).length,
    license_metadata_missing: repositories.filter(row => row.license_spdx === null).length
  };
  return {
    schema_version: "1.0",
    generated_at: generatedAt,
    owner,
    source: "GitHub REST API: users/{owner}/repos with pagination",
    token_source: tokenSource,
    access_mode: tokenSource === "owner_read_token" ? "owner-audit-secret" : "repository-scoped-GITHUB_TOKEN",
    coverage_status: tokenSource === "owner_read_token" ? "TOKEN_SCOPE_REQUIRES_OWNER_REVIEW" : "PARTIAL_REPOSITORY_TOKEN_ONLY",
    scope: "Repositories returned by this workflow token. A repository-scoped GITHUB_TOKEN does not prove complete owner or private-repository coverage; a dedicated read-only owner token can expand visibility but still does not prove authorship or licence.",
    counts,
    repositories
  };
}

export function renderStepSummary(report) {
  const c = report.counts;
  return [
    "# 👑💎 TRTT Voyage — Repository Inventory",
    "",
    `- Generated: ${report.generated_at}`,
    `- Owner queried: ${report.owner}`,
    `- Token source: ${report.token_source} (${report.access_mode})`,
    `- Coverage status: ${report.coverage_status}`,
    `- Total returned: **${c.total_returned}**`,
    `- Public: ${c.public} · Private visible to token: ${c.private}`,
    `- Forks: ${c.forks} · Non-fork candidates: ${c.first_party_candidates} · Unknown fork status: ${c.unknown_fork_status}`,
    `- Archived: ${c.archived} · Missing license metadata: ${c.license_metadata_missing}`,
    "",
    "> **Provenance boundary:** fork=false identifies a first-party candidate, not proven authorship. Source history, licence, upstream attribution and commercial-use rights still require review.",
    "> **Coverage boundary:** private repositories outside this token's grants may be omitted. This is a metadata inventory, not a source-code, security, originality or quality audit.",
    "",
    "The full machine-readable inventory is attached as the workflow artifact."
  ].join("\n");
}

async function main() {
  const owner = process.env.OWNER || "TRTT-VOYAGE";
  const token = process.env.GH_TOKEN;
  const rows = await fetchOwnerRepositories({owner, token});
  const report = buildInventoryReport(rows, owner, new Date().toISOString(), process.env.TOKEN_SOURCE || "unspecified");
  await writeFile("trtt-repository-inventory.json", JSON.stringify(report, null, 2) + "\n");
  const summary = renderStepSummary(report) + "\n";
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
  process.stdout.write(summary);
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  main().catch(error => {
    process.stderr.write(`Repository inventory failed: ${error.message}\n`);
    process.exitCode = 1;
  });
}
