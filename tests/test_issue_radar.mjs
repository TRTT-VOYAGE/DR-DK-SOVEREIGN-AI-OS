import test from "node:test";
import assert from "node:assert/strict";
import {normalizeExport,summarize,filterRecords} from "../products/trtt-issue-radar/issue-radar.mjs";
const sample=[
 {number:4,title:"Fix login",state:"open",labels:[{name:"bug"}],updated_at:"2026-12-03T10:00:00Z",html_url:"https://github.com/x/y/issues/4"},
 {number:5,title:"Add export",state:"open",pull_request:{url:"https://api.github.com/pulls/5"},labels:["enhancement"],updated_at:"2026-12-02T10:00:00Z"},
 {number:6,title:"Old task",state:"closed",labels:[],updated_at:"2026-12-01T10:00:00Z"}
];
test("normalizes issue arrays and detects pull requests",()=>{const records=normalizeExport(sample);assert.equal(records.length,3);assert.equal(records[0].type,"issue");assert.equal(records[1].type,"pr");assert.deepEqual(records[0].labels,["bug"]);});
test("accepts wrapped exports and ignores malformed rows",()=>{assert.equal(normalizeExport({items:[...sample,null,"bad"]}).length,3);assert.throws(()=>normalizeExport({data:sample}),/Expected/);});
test("summarizes open issues, open PRs and closed records",()=>{assert.deepEqual(summarize(normalizeExport(sample)),{total:3,openIssues:1,openPrs:1,closed:1});});
test("filters by title, label, type and state",()=>{const records=normalizeExport(sample);assert.equal(filterRecords(records,{query:"bug"}).length,1);assert.equal(filterRecords(records,{kind:"pr"}).length,1);assert.equal(filterRecords(records,{state:"closed"}).length,1);});
test("rejects non-HTTPS record links",()=>{const records=normalizeExport([{number:1,title:"Unsafe",state:"open",html_url:"javascript:alert(1)"}]);assert.equal(records[0].url,"");});