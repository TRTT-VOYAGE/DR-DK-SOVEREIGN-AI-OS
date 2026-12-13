import test from "node:test";
import assert from "node:assert/strict";
import {normalizeExport,summarize,filterRecords} from "../../apps/workspaces/developer-tools/trtt-issue-radar/issue-radar.mjs";
const sample=[
 {number:4,title:"Fix login",state:"open",labels:[{name:"bug"}],updated_at:"2026-12-03T10:00:00Z",html_url:"https://github.com/x/y/issues/4"},
 {number:5,title:"Add export",state:"open",pull_request:{url:"https://api.github.com/pulls/5"},labels:["enhancement"],updated_at:"2026-12-02T10:00:00Z"},
 {number:6,title:"Old task",state:"closed",labels:[],updated_at:"2026-12-01T10:00:00Z"}
];
test("normalizes issue arrays and detects pull requests",()=>{const records=normalizeExport(sample);assert.equal(records.length,3);assert.equal(records[0].type,"issue");assert.equal(records[1].type,"pr");assert.deepEqual(records[0].labels,["bug"]);});
test("accepts wrapped exports and ignores malformed rows",()=>{assert.equal(normalizeExport({items:[...sample,null,"bad"]}).length,3);assert.throws(()=>normalizeExport({data:sample}),/Expected/);});
test("summarizes open issues, open PRs, closed records and untriaged issues",()=>{assert.deepEqual(summarize(normalizeExport(sample)),{total:3,openIssues:1,openPrs:1,closed:1,untriaged:0});});
test("filters by title, label, type and state",()=>{const records=normalizeExport(sample);assert.equal(filterRecords(records,{query:"bug"}).length,1);assert.equal(filterRecords(records,{kind:"pr"}).length,1);assert.equal(filterRecords(records,{state:"closed"}).length,1);});
test("rejects non-HTTPS record links",()=>{const records=normalizeExport([{number:1,title:"Unsafe",state:"open",html_url:"javascript:alert(1)"}]);assert.equal(records[0].url,"");});
test("assigns explicit critical labels to P0 and keeps human review required",()=>{const issue=normalizeExport([{number:7,title:"Outage",state:"open",labels:["critical"]}])[0];assert.equal(issue.triage.priority,"P0");assert.equal(issue.triage.needsHumanReview,true);});
test("assigns security and urgent signals to P1",()=>{const security=normalizeExport([{title:"Security vulnerability",state:"open"}])[0];const urgent=normalizeExport([{title:"Task",state:"open",labels:["urgent"]}])[0];assert.equal(security.triage.priority,"P1");assert.equal(security.triage.category,"Security");assert.equal(urgent.triage.priority,"P1");});
test("assigns bug labels to P2 and feature labels to P3",()=>{const rows=normalizeExport([{title:"Fix crash",state:"open"},{title:"Add option",state:"open",labels:["enhancement"]}]);assert.equal(rows[0].triage.priority,"P2");assert.equal(rows[1].triage.priority,"P3");});
test("leaves ambiguous issues untriaged and sorts known priority first",()=>{const rows=normalizeExport([{number:1,title:"Unknown",state:"open"},{number:2,title:"Feature",state:"open",labels:["feature"]},{number:3,title:"Critical",state:"open",labels:["P0"]}]);assert.equal(rows[0].triage.priority,"Untriaged");assert.deepEqual(filterRecords(rows).map(row=>row.number),[3,2,1]);assert.equal(summarize(rows).untriaged,1);});
test("pull requests are not assigned issue priority",()=>{const pr=normalizeExport([{title:"Change",state:"open",pull_request:{}}])[0];assert.equal(pr.triage.priority,"N/A");});
test("priority filtering is deterministic",()=>{const rows=normalizeExport([{title:"Bug",state:"open",labels:["bug"]},{title:"Feature",state:"open",labels:["feature"]}]);assert.equal(filterRecords(rows,{priority:"P2"}).length,1);});
