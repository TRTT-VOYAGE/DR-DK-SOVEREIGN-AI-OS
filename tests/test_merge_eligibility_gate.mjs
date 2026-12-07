import test from "node:test";
import assert from "node:assert/strict";
import {evaluateMergeEligibility} from "../agent-bridge/merge-eligibility-gate.mjs";
const sha="a".repeat(40);
const pullRequest={state:"open",merged:false,draft:false,mergeable:true,head_sha:sha,author_login:"author"};
const checks=[{name:"unit",status:"completed",conclusion:"success"},{name:"policy",status:"completed",conclusion:"success"}];
const reviews=[{state:"APPROVED",user:"reviewer",id:1}];
const branchProtection={enabled:true,required_status_checks:true,required_pull_request_reviews:true,admin_bypass_allowed:false};
const base={pullRequest,checks,reviews,branchProtection,currentHeadSha:sha,testedHeadSha:sha,requiredCheckNames:["unit","policy"],requiredApprovals:1,unresolvedReviewThreads:0,ownerApproval:true};

test("PASS requires exact tested head, protected branch, green checks, independent approval and owner authorization",()=>{
 const r=evaluateMergeEligibility(base);
 assert.equal(r.status,"PASS"); assert.equal(r.merge_eligible,true);
 assert.match(r.action,/owner performs/);
 assert.equal(r.evidence.independent_review_verified,true);
});
test("solo-owner mode passes without fabricating a human approval",()=>{
 const r=evaluateMergeEligibility({...base,reviews:[],requiredApprovals:0});
 assert.equal(r.status,"PASS"); assert.equal(r.evidence.review_mode,"solo-owner");
 assert.equal(r.evidence.approvals,0); assert.equal(r.evidence.independent_review_verified,false);
 assert.equal(r.evidence.independent_review_status,"NOT REQUIRED — SOLO OWNER MODE");
});
test("independent-review policy still blocks when one approval is required",()=>{
 const r=evaluateMergeEligibility({...base,reviews:[],requiredApprovals:1});
 assert.equal(r.status,"BLOCKED"); assert.equal(r.evidence.approvals,0);
});
test("blocks absent explicit owner authorization",()=>assert.equal(evaluateMergeEligibility({...base,ownerApproval:false}).status,"BLOCKED"));
test("blocks PR author self-approval",()=>{
 const r=evaluateMergeEligibility({...base,reviews:[{state:"APPROVED",user:"author",id:2}]});
 assert.equal(r.status,"BLOCKED"); assert.equal(r.evidence.approvals,0);
});
test("latest change request invalidates earlier approval",()=>assert.equal(evaluateMergeEligibility({...base,reviews:[
 {state:"APPROVED",user:"reviewer",id:1,submitted_at:"2026-01-01T00:00:00Z"},
 {state:"CHANGES_REQUESTED",user:"reviewer",id:2,submitted_at:"2026-01-02T00:00:00Z"}
]}).status,"FAIL"));
test("later approval supersedes earlier change request",()=>assert.equal(evaluateMergeEligibility({...base,reviews:[
 {state:"CHANGES_REQUESTED",user:"reviewer",id:1,submitted_at:"2026-01-01T00:00:00Z"},
 {state:"APPROVED",user:"reviewer",id:2,submitted_at:"2026-01-02T00:00:00Z"}
]}).status,"PASS"));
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
test("blocks unresolved review threads and incomplete PR state",()=>{
 assert.equal(evaluateMergeEligibility({...base,unresolvedReviewThreads:1}).status,"BLOCKED");
 assert.equal(evaluateMergeEligibility({...base,pullRequest:{...pullRequest,draft:true}}).status,"BLOCKED");
});
test("returns NOT TESTED for incomplete or malformed evidence",()=>{
 assert.equal(evaluateMergeEligibility({pullRequest}).status,"NOT TESTED");
 assert.equal(evaluateMergeEligibility({...base,checks:[{name:"unit",status:"bad"}]}).status,"NOT TESTED");
 assert.equal(evaluateMergeEligibility({...base,pullRequest:{...pullRequest,author_login:undefined}}).status,"NOT TESTED");
});
