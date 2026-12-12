const GOOD = new Set(["success","neutral","skipped"]);
const STATES = new Set(["queued","in_progress","completed"]);
const CONCLUSIONS = new Set(["success","failure","cancelled","skipped","neutral"]);

const result = (status, reason, evidence = {}) => ({
  status, merge_eligible: status === "PASS", reasons: reason ? [reason] : [], evidence
});

/**
 * Read-only merge eligibility assessment. Never performs a merge.
 * Set requiredApprovals=0 for transparent solo-owner mode; no human approval is implied.
 */
export function evaluateMergeEligibility({
  pullRequest, checks, reviews, branchProtection, currentHeadSha, testedHeadSha,
  requiredCheckNames = [], requiredApprovals = 1, unresolvedReviewThreads = null, ownerApproval = false
} = {}) {
  if (!pullRequest || typeof pullRequest.author_login !== "string" || !Array.isArray(checks) || !Array.isArray(reviews) ||
      !Array.isArray(requiredCheckNames) || !branchProtection || typeof currentHeadSha !== "string" ||
      typeof testedHeadSha !== "string" || !Number.isInteger(requiredApprovals) || requiredApprovals < 0 ||
      !Number.isInteger(unresolvedReviewThreads) || typeof ownerApproval !== "boolean") {
    return result("NOT TESTED","complete PR (including author), CI, review, branch-protection, SHA and approval evidence is required");
  }
  const identityProblems = [];
  if (pullRequest.state !== "open") identityProblems.push("pull request is not open");
  if (pullRequest.merged !== false) identityProblems.push("pull request merged state is not explicitly false");
  if (pullRequest.draft !== false) identityProblems.push("pull request draft state is not explicitly false");
  if (pullRequest.mergeable !== true) identityProblems.push("GitHub mergeability is not explicitly true");
  if (identityProblems.length) return result("BLOCKED",identityProblems.join("; "),{});
  if (!pullRequest.head_sha || pullRequest.head_sha !== currentHeadSha || currentHeadSha !== testedHeadSha) {
    return result("BLOCKED","the current PR head is not the exact tested commit",{pr_head:pullRequest.head_sha ?? null,current_head:currentHeadSha,tested_head:testedHeadSha});
  }
  if (branchProtection.enabled !== true || branchProtection.required_status_checks !== true ||
      branchProtection.required_pull_request_reviews !== true || branchProtection.admin_bypass_allowed !== false) {
    return result("BLOCKED","branch protection evidence is incomplete or permits bypass");
  }
  const byName = new Map();
  for (const check of checks) {
    if (!check || typeof check.name !== "string" || !STATES.has(check.status) || (check.conclusion != null && !CONCLUSIONS.has(check.conclusion))) return result("NOT TESTED","invalid check-run evidence");
    byName.set(check.name,check);
  }
  const missing = requiredCheckNames.filter(name=>!byName.has(name));
  const pending = requiredCheckNames.filter(name=>{const c=byName.get(name); return c && (c.status!=="completed" || c.conclusion==null);});
  const failed = requiredCheckNames.filter(name=>{const c=byName.get(name); return c && c.status==="completed" && !GOOD.has(c.conclusion);});
  if (failed.length) return result("FAIL","one or more required checks failed",{failed_checks:failed});
  if (missing.length || pending.length) return result("BLOCKED","required checks are missing or incomplete",{missing_checks:missing,pending_checks:pending});
  // Latest review state per reviewer is authoritative; PR-author approvals never count.
  const latestByReviewer = new Map();
  for (const review of reviews) {
    if (typeof review?.user !== "string") continue;
    const previous = latestByReviewer.get(review.user);
    const order = review.submitted_at ? Date.parse(review.submitted_at) : Number(review.id ?? 0);
    const previousOrder = previous?.submitted_at ? Date.parse(previous.submitted_at) : Number(previous?.id ?? -1);
    if (!previous || order >= previousOrder) latestByReviewer.set(review.user,review);
  }
  const latestReviews = [...latestByReviewer.entries()];
  if (latestReviews.some(([user,r])=>user!==pullRequest.author_login && r.state==="CHANGES_REQUESTED")) return result("FAIL","an independent reviewer has requested changes");
  const approvals = new Set(latestReviews.filter(([user,r])=>user!==pullRequest.author_login && r.state==="APPROVED").map(([user])=>user));
  if (approvals.size < requiredApprovals) return result("BLOCKED","required distinct independent human approvals are missing",{approvals:approvals.size,required:requiredApprovals,pr_author_excluded:true});
  if (unresolvedReviewThreads !== 0) return result("BLOCKED","unresolved review threads remain",{unresolved_review_threads:unresolvedReviewThreads});
  if (ownerApproval !== true) return result("BLOCKED","explicit owner authorization for merge has not been supplied");
  const soloOwnerMode = requiredApprovals === 0;
  return {
    status:"PASS",merge_eligible:true,reasons:[],
    evidence:{
      head_sha:currentHeadSha,required_checks:requiredCheckNames,passed_checks:requiredCheckNames.length,
      approvals:approvals.size,required_approvals:requiredApprovals,review_mode:soloOwnerMode?"solo-owner":"independent-review",
      independent_review_verified:approvals.size>0,independent_review_status:soloOwnerMode&&approvals.size===0?"NOT REQUIRED — SOLO OWNER MODE":"APPROVED",
      unresolved_review_threads:0,branch_protection_verified:true,owner_approval:true
    },
    action:"NONE — assessment only; the owner performs any merge"
  };
}
