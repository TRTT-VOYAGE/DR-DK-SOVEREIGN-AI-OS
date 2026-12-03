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
    return {number,title:typeof row.title === "string" ? row.title : "(untitled record)",type:isPullRequest ? "pr" : "issue",state,labels,updatedAt:typeof row.updated_at === "string" ? row.updated_at : "",url:typeof row.html_url === "string" && /^https:\/\//i.test(row.html_url) ? row.html_url : ""};
  });
}
export function summarize(records) {
  return records.reduce((result,record) => {
    result.total += 1;
    if(record.type === "issue" && record.state === "open") result.openIssues += 1;
    if(record.type === "pr" && record.state === "open") result.openPrs += 1;
    if(record.state === "closed") result.closed += 1;
    return result;
  },{total:0,openIssues:0,openPrs:0,closed:0});
}
export function filterRecords(records,{query="",kind="all",state="all"}={}) {
  const needle=String(query).trim().toLocaleLowerCase();
  return records.filter(record => {
    if(kind !== "all" && record.type !== kind) return false;
    if(state !== "all" && record.state !== state) return false;
    if(!needle) return true;
    return [record.number,record.title,...record.labels].join(" ").toLocaleLowerCase().includes(needle);
  }).sort((a,b)=>(b.updatedAt||"").localeCompare(a.updatedAt||"")||(b.number||0)-(a.number||0));
}