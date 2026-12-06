const PRIORITY_ORDER = { P0: 0, P1: 1, P2: 2, P3: 3, Untriaged: 4, "N/A": 5 };

function triageIssue(title, labels) {
  const normalized = labels.map(label => label.toLocaleLowerCase().trim());
  const text = [title, ...normalized].join(" ").toLocaleLowerCase();
  const has = (...values) => normalized.some(label => values.includes(label));
  if (has("p0", "priority: critical", "priority-critical", "severity: critical", "blocker", "critical")) {
    return { priority: "P0", category: "Critical", reason: "An explicit critical/blocker label is present.", needsHumanReview: true };
  }
  if (has("p1", "priority: high", "priority-high", "severity: high", "urgent", "security") || /\\b(security vulnerability|data breach|credential leak)\\b/.test(text)) {
    return { priority: "P1", category: has("security") || /\\b(security vulnerability|data breach|credential leak)\\b/.test(text) ? "Security" : "High priority", reason: "An explicit high/urgent/security signal is present.", needsHumanReview: true };
  }
  if (has("p2", "priority: medium", "priority-medium", "bug", "defect") || /\\b(bug|crash|regression|broken)\\b/.test(title.toLocaleLowerCase())) {
    return { priority: "P2", category: "Bug", reason: "A bug/defect or medium-priority signal is present.", needsHumanReview: true };
  }
  if (has("p3", "priority: low", "priority-low", "enhancement", "feature", "documentation", "docs")) {
    return { priority: "P3", category: has("documentation", "docs") ? "Documentation" : "Enhancement", reason: "An explicit low-priority or planned-work label is present.", needsHumanReview: true };
  }
  return { priority: "Untriaged", category: "Needs review", reason: "No recognized priority signal was found; a maintainer must classify it.", needsHumanReview: true };
}

export function normalizeExport(input) {
  const rows = Array.isArray(input) ? input : input && Array.isArray(input.items) ? input.items : null;
  if (!rows) throw new TypeError("Expected a JSON array or an object with an items array");
  return rows.filter(row => row && typeof row === "object" && !Array.isArray(row)).map(row => {
    const isPullRequest = Boolean(row.pull_request);
    const number = Number.isSafeInteger(row.number) ? row.number : null;
    const labels = Array.isArray(row.labels) ? row.labels.map(label =>
      typeof label === "string" ? label : label && typeof label.name === "string" ? label.name : ""
    ).filter(Boolean) : [];
    const state = row.state === "closed" ? "closed" : row.state === "open" ? "open" : "unknown";
    const triage = isPullRequest
      ? { priority: "N/A", category: "Pull request", reason: "Pull requests are not issue-prioritized by this ruleset.", needsHumanReview: true }
      : triageIssue(typeof row.title === "string" ? row.title : "", labels);
    return {number,title:typeof row.title === "string" ? row.title : "(untitled record)",type:isPullRequest ? "pr" : "issue",state,labels,triage,updatedAt:typeof row.updated_at === "string" ? row.updated_at : "",url:typeof row.html_url === "string" && /^https:\\/\\//i.test(row.html_url) ? row.html_url : ""};
  });
}
export function summarize(records) {
  return records.reduce((result,record) => {
    result.total += 1;
    if(record.type === "issue" && record.state === "open") result.openIssues += 1;
    if(record.type === "pr" && record.state === "open") result.openPrs += 1;
    if(record.state === "closed") result.closed += 1;
    if(record.type === "issue" && record.triage?.priority === "Untriaged" && record.state === "open") result.untriaged += 1;
    return result;
  },{total:0,openIssues:0,openPrs:0,closed:0,untriaged:0});
}
export function filterRecords(records,{query="",kind="all",state="all",priority="all"}={}) {
  const needle=String(query).trim().toLocaleLowerCase();
  return records.filter(record => {
    if(kind !== "all" && record.type !== kind) return false;
    if(state !== "all" && record.state !== state) return false;
    if(priority !== "all" && record.triage?.priority !== priority) return false;
    if(!needle) return true;
    return [record.number,record.title,...record.labels,record.triage?.category,record.triage?.reason].join(" ").toLocaleLowerCase().includes(needle);
  }).sort((a,b)=>(PRIORITY_ORDER[a.triage?.priority] ?? 9)-(PRIORITY_ORDER[b.triage?.priority] ?? 9)||(b.updatedAt||"").localeCompare(a.updatedAt||"")||(b.number||0)-(a.number||0));
}
