import test from "node:test";
import assert from "node:assert/strict";
import {evaluatePullRequest} from "../../engine/agent-bridge/pull-request-verifier.mjs";

const pr={number:59,state:"open",merged:false,draft:false,mergeable:true,
  author_login:"pr-author",
  head_repo_full_name:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
  head:"feature/change",base:"main"};
const checks=[
  {name:"unit",status:"completed",conclusion:"success"},
  {name:"governance",status:"completed",conclusion:"success"}
];
const reviews=[{state:"APPROVED",user:"reviewer"}];
const expected={expectedRepository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
  expectedHead:"feature/change",expectedBase:"main",
  requiredCheckNames:["unit","governance"],requiredApprovals:1};

const evaluate=(overrides={})=>evaluatePullRequest({
  pullRequest:pr,checks,reviews,...expected,...overrides
});

test("passes only when PR identity, mergeability, required checks and independent approval are satisfied",()=>{
  const result=evaluate();
  assert.equal(result.status,"PASS");
  assert.equal(result.merge_safe,true);
  assert.equal(result.evidence.passed_checks,2);
  assert.equal(result.evidence.pr_author_excluded,true);
});

test("fails on wrong repository, head, base, closed, merged or draft PR",()=>{
  for (const patch of [
    {head_repo_full_name:"someone/fork"},
    {head:"feature/other"},
    {base:"develop"},
    {state:"closed"},
    {merged:true},
    {draft:true}
  ]) {
    const result=evaluate({pullRequest:{...pr,...patch}});
    assert.equal(result.status,"FAIL");
    assert.equal(result.merge_safe,false);
  }
});

test("blocks when mergeability is false or unknown",()=>{
  assert.equal(evaluate({pullRequest:{...pr,mergeable:false}}).status,"BLOCKED");
  assert.equal(evaluate({pullRequest:{...pr,mergeable:null}}).status,"BLOCKED");
});

test("blocks for missing or pending required checks",()=>{
  assert.equal(evaluate({checks:[checks[0]]}).status,"BLOCKED");
  assert.equal(evaluate({checks:[checks[0],{...checks[1],status:"in_progress",conclusion:null}]}).status,"BLOCKED");
});

test("fails when a required check fails or the latest independent review requests changes",()=>{
  assert.equal(evaluate({checks:[checks[0],{...checks[1],conclusion:"failure"}]}).status,"FAIL");
  assert.equal(evaluate({reviews:[...reviews,{state:"CHANGES_REQUESTED",user:"second-reviewer"}]}).status,"FAIL");
});

test("blocks when required independent human approval is absent or insufficient",()=>{
  assert.equal(evaluate({reviews:[]}).status,"BLOCKED");
  assert.equal(evaluate({reviews:[{state:"APPROVED",user:"pr-author"}]}).status,"BLOCKED");
});

test("uses only the latest review state for each independent reviewer",()=>{
  const approvedAfterChanges=evaluate({reviews:[
    {state:"CHANGES_REQUESTED",user:"reviewer",id:2,submitted_at:"2026-12-24T09:00:00Z"},
    {state:"APPROVED",user:"reviewer",id:1,submitted_at:"2026-12-24T10:00:00Z"}
  ]});
  assert.equal(approvedAfterChanges.status,"PASS");

  const changesAfterApproval=evaluate({reviews:[
    {state:"APPROVED",user:"reviewer",id:2,submitted_at:"2026-12-24T09:00:00Z"},
    {state:"CHANGES_REQUESTED",user:"reviewer",id:1,submitted_at:"2026-12-24T10:00:00Z"}
  ]});
  assert.equal(changesAfterApproval.status,"FAIL");

  const commentAfterApproval=evaluate({reviews:[
    {state:"APPROVED",user:"reviewer",id:1,submitted_at:"2026-12-24T09:00:00Z"},
    {state:"COMMENTED",user:"reviewer",id:2,submitted_at:"2026-12-24T10:00:00Z"}
  ]});
  assert.equal(commentAfterApproval.status,"BLOCKED");
});

test("requires PR author identity whenever independent approvals are required",()=>{
  const result=evaluate({pullRequest:{...pr,author_login:undefined}});
  assert.equal(result.status,"NOT TESTED");
});

test("returns NOT TESTED for missing or malformed evidence",()=>{
  assert.equal(evaluate({pullRequest:null}).status,"NOT TESTED");
  assert.equal(evaluate({checks:null}).status,"NOT TESTED");
  assert.equal(evaluate({checks:[{name:"unit",status:"unknown"}]}).status,"NOT TESTED");
  assert.equal(evaluate({reviews:[{user:"reviewer",state:"UNKNOWN"}]}).status,"NOT TESTED");
});

test("ignores pending draft reviews when selecting the latest submitted review",()=>{
  const pendingAfterApproval=evaluate({reviews:[
    {state:"APPROVED",user:"reviewer",id:10,submitted_at:"2026-12-24T09:00:00Z"},
    {state:"PENDING",user:"reviewer",id:11,submitted_at:null}
  ]});
  assert.equal(pendingAfterApproval.status,"PASS");

  const pendingAfterChanges=evaluate({reviews:[
    {state:"CHANGES_REQUESTED",user:"reviewer",id:20,submitted_at:"2026-12-24T09:00:00Z"},
    {state:"PENDING",user:"reviewer",id:21,submitted_at:null}
  ]});
  assert.equal(pendingAfterChanges.status,"FAIL");

  const pendingOnly=evaluate({reviews:[
    {state:"PENDING",user:"reviewer",id:30,submitted_at:null}
  ]});
  assert.equal(pendingOnly.status,"BLOCKED");
});
