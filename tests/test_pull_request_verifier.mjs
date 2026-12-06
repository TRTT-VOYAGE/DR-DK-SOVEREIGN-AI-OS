import test from "node:test";
import assert from "node:assert/strict";
import {evaluatePullRequest} from "../agent-bridge/pull-request-verifier.mjs";

const pr={number:59,state:"open",merged:false,draft:false,mergeable:true,
  head_repo_full_name:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
  head:"feature/change",base:"main"};
const checks=[
  {name:"unit",status:"completed",conclusion:"success"},
  {name:"governance",status:"completed",conclusion:"success"}
];
const reviews=[{state:"APPROVED",user:"owner"}];
const expected={expectedRepository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
  expectedHead:"feature/change",expectedBase:"main",
  requiredCheckNames:["unit","governance"],requiredApprovals:1};

test("passes only when PR identity, mergeability, required checks and approval are satisfied",()=>{
  const result=evaluatePullRequest({pullRequest:pr,checks,reviews,...expected});
  assert.equal(result.status,"PASS");
  assert.equal(result.merge_safe,true);
  assert.equal(result.evidence.passed_checks,2);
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
    const result=evaluatePullRequest({pullRequest:{...pr,...patch},checks,reviews,...expected});
    assert.equal(result.status,"FAIL");
    assert.equal(result.merge_safe,false);
  }
});

test("blocks when mergeability is false or unknown",()=>{
  assert.equal(evaluatePullRequest({pullRequest:{...pr,mergeable:false},checks,reviews,...expected}).status,"BLOCKED");
  assert.equal(evaluatePullRequest({pullRequest:{...pr,mergeable:null},checks,reviews,...expected}).status,"BLOCKED");
});

test("blocks for missing or pending required checks",()=>{
  assert.equal(evaluatePullRequest({pullRequest:pr,checks:[checks[0]],reviews,...expected}).status,"BLOCKED");
  assert.equal(evaluatePullRequest({pullRequest:pr,checks:[checks[0],{...checks[1],status:"in_progress",conclusion:null}],reviews,...expected}).status,"BLOCKED");
});

test("fails when a required check fails or reviewer requests changes",()=>{
  assert.equal(evaluatePullRequest({pullRequest:pr,checks:[checks[0],{...checks[1],conclusion:"failure"}],reviews,...expected}).status,"FAIL");
  assert.equal(evaluatePullRequest({pullRequest:pr,checks,reviews:[...reviews,{state:"CHANGES_REQUESTED",user:"reviewer"}],...expected}).status,"FAIL");
});

test("blocks when required human approval is absent or insufficient",()=>{
  assert.equal(evaluatePullRequest({pullRequest:pr,checks,reviews:[],...expected}).status,"BLOCKED");
});

test("returns NOT TESTED for missing or malformed evidence",()=>{
  assert.equal(evaluatePullRequest({pullRequest:null,checks,reviews,...expected}).status,"NOT TESTED");
  assert.equal(evaluatePullRequest({pullRequest:pr,checks:null,reviews,...expected}).status,"NOT TESTED");
  assert.equal(evaluatePullRequest({pullRequest:pr,checks:[{name:"unit",status:"unknown"}],reviews,...expected}).status,"NOT TESTED");
});
