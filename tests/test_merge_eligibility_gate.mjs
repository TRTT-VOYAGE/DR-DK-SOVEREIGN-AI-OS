import test from "node:test";
import assert from "node:assert/strict";
import {evaluateMergeEligibility} from "../agent-bridge/merge-eligibility-gate.mjs";

const sha="a".repeat(40);
const pullRequest={state:"open",merged:false,draft:false,mergeable:true,head_sha:sha};
const checks=[{name:"unit",status:"completed",conclusion:"success"},{name:"policy",status:"completed",conclusion:"success"}];
const reviews=[{state:"APPROVED",user:"owner"}];
const branchProtection={enabled:true,required_status_checks:true,required_pull_request_reviews:true,admin_bypass_allowed:false};
const base={pullRequest,checks,reviews,branchProtection,currentHeadSha:sha,testedHeadSha:sha,
 requiredCheckNames:["unit","policy"],requiredApprovals:1,unresolvedReviewThreads:0,ownerApproval:true};

test("PASS requires exact tested head, protected branch, green checks, approval and owner authorization",()=>{
 const r=evaluateMergeEligibility(base);
 assert.equal(r.status,"PASS"); assert.equal(r.merge_eligible,true);
 assert.match(r.action,/assessment only/);
});
test("blocks absent explicit owner authorization",()=>{
 assert.equal(evaluateMergeEligibility({...base,ownerApproval:false}).status,"BLOCKED");
});
test("blocks stale or mismatched tested commit",()=>{
 assert.equal(evaluateMergeEligibility({...base,testedHeadSha:"b".repeat(40)}).status,"BLOCKED");
 assert.equal(evaluateMergeEligibility({...base,pullRequest:{...pullRequest,head_sha:"c".repeat(40)}}).status,"BLOCKED");
});
test("blocks incomplete or bypassable branch protection",()=>{
 for(const patch of [{enabled:false},{required_status_checks:false},{required_pull_request_reviews:false},{admin_bypass_allowed:true}])
  assert.equal(evaluateMergeEligibility({...base,branchProtection:{...branchProtection,...patch}}).status,"BLOCKED");
});
test("blocks missing or pending required checks and fails failed checks",()=>{
 assert.equal(evaluateMergeEligibility({...base,checks:[checks[0]]}).status,"BLOCKED");
 assert.equal(evaluateMergeEligibility({...base,checks:[checks[0],{...checks[1],status:"in_progress",conclusion:null}]}).status,"BLOCKED");
 assert.equal(evaluateMergeEligibility({...base,checks:[checks[0],{...checks[1],conclusion:"failure"}]}).status,"FAIL");
});
test("requires distinct approvals and no changes requested",()=>{
 assert.equal(evaluateMergeEligibility({...base,reviews:[]}).status,"BLOCKED");
 assert.equal(evaluateMergeEligibility({...base,reviews:[...reviews,{state:"CHANGES_REQUESTED",user:"reviewer"}]}).status,"FAIL");
});
test("blocks unresolved review threads and incomplete PR state",()=>{
 assert.equal(evaluateMergeEligibility({...base,unresolvedReviewThreads:1}).status,"BLOCKED");
 assert.equal(evaluateMergeEligibility({...base,pullRequest:{...pullRequest,draft:true}}).status,"BLOCKED");
});
test("returns NOT TESTED for incomplete or malformed evidence",()=>{
 assert.equal(evaluateMergeEligibility({pullRequest}).status,"NOT TESTED");
 assert.equal(evaluateMergeEligibility({...base,checks:[{name:"unit",status:"bad"}]}).status,"NOT TESTED");
});
