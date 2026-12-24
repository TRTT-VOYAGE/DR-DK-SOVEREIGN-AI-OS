const VALID_OUTCOMES = new Set(["success","failure","cancelled","skipped","neutral"]);
const TERMINAL_GOOD = new Set(["success","neutral","skipped"]);
const VALID_CHECK_STATES = new Set(["queued","in_progress","completed"]);
const VALID_REVIEW_STATES = new Set(["APPROVED","CHANGES_REQUESTED","COMMENTED","DISMISSED","PENDING"]);

function blocked(reason, evidence = {}) {
  return {status:"BLOCKED",merge_safe:false,reasons:[reason],evidence};
}

function reviewUser(review) {
  if (typeof review?.user === "string") return review.user;
  if (typeof review?.user?.login === "string") return review.user.login;
  return null;
}

function reviewOrder(review) {
  const submittedAt = Date.parse(review?.submitted_at ?? "");
  if (Number.isFinite(submittedAt)) return submittedAt;
  const id = Number(review?.id ?? 0);
  return Number.isFinite(id) ? id : 0;
}

export function evaluatePullRequest({
  pullRequest,
  checks,
  reviews,
  expectedRepository,
  expectedHead,
  expectedBase,
  requiredCheckNames = [],
  requiredApprovals = 1
} = {}) {
  if (!pullRequest || typeof pullRequest !== "object") {
    return {status:"NOT TESTED",merge_safe:false,reasons:["pull request metadata is missing"],evidence:{}};
  }
  if (!Array.isArray(checks) || !Array.isArray(reviews) ||
      !Array.isArray(requiredCheckNames) ||
      !Number.isInteger(requiredApprovals) || requiredApprovals < 0) {
    return {status:"NOT TESTED",merge_safe:false,reasons:["checks, reviews, required checks and approval threshold must be supplied"],evidence:{}};
  }

  const authorLogin = pullRequest.author_login ?? pullRequest.user?.login ?? null;
  if (requiredApprovals > 0 && (typeof authorLogin !== "string" || authorLogin.trim() === "")) {
    return {status:"NOT TESTED",merge_safe:false,reasons:["PR author identity is required to exclude self-approval"],evidence:{}};
  }

  const reasons = [];
  if (expectedRepository && pullRequest.head_repo_full_name !== expectedRepository) reasons.push("head repository does not match the expected repository");
  if (expectedHead && pullRequest.head !== expectedHead) reasons.push("head branch does not match the expected branch");
  if (expectedBase && pullRequest.base !== expectedBase) reasons.push("base branch does not match the expected branch");
  if (pullRequest.state !== "open") reasons.push("pull request is not open");
  if (pullRequest.merged === true) reasons.push("pull request is already merged");
  if (pullRequest.draft === true) reasons.push("pull request is still a draft");
  if (reasons.length) return {status:"FAIL",merge_safe:false,reasons,evidence:{pull_request_number:pullRequest.number ?? null}};

  if (pullRequest.mergeable === false) return blocked("GitHub reports the pull request is not mergeable");
  if (pullRequest.mergeable !== true) return blocked("GitHub mergeability is unknown or has not been computed");

  const checkByName = new Map();
  for (const check of checks) {
    if (!check || typeof check.name !== "string" ||
        !VALID_CHECK_STATES.has(check.status) ||
        (check.conclusion != null && !VALID_OUTCOMES.has(check.conclusion))) {
      return {status:"NOT TESTED",merge_safe:false,reasons:["check-run evidence contains an invalid record"],evidence:{}};
    }
    checkByName.set(check.name, check);
  }
  const missing = requiredCheckNames.filter(name => !checkByName.has(name));
  const pending = requiredCheckNames.filter(name => {
    const check = checkByName.get(name);
    return check && (check.status !== "completed" || check.conclusion == null);
  });
  const failed = requiredCheckNames.filter(name => {
    const check = checkByName.get(name);
    return check && check.status === "completed" && !TERMINAL_GOOD.has(check.conclusion);
  });
  if (failed.length) return {status:"FAIL",merge_safe:false,reasons:["one or more required checks failed"],evidence:{failed_checks:failed}};
  if (missing.length || pending.length) return blocked("required checks are missing or still running",{missing_checks:missing,pending_checks:pending});

  // The latest submitted review per reviewer is authoritative. The PR author
  // is never an independent reviewer, and superseded review states do not count.
  const latestByReviewer = new Map();
  for (const review of reviews) {
    const reviewer = reviewUser(review);
    if (!reviewer) continue;
    if (!VALID_REVIEW_STATES.has(review?.state)) {
      return {status:"NOT TESTED",merge_safe:false,reasons:["review evidence contains an invalid state"],evidence:{reviewer}};
    }
    // PENDING reviews are drafts, not submitted review decisions. They must
    // never supersede the latest submitted review from this reviewer.
    if (review.state === "PENDING") continue;
    const previous = latestByReviewer.get(reviewer);
    if (!previous || reviewOrder(review) >= reviewOrder(previous)) latestByReviewer.set(reviewer,review);
  }
  const independentReviews = [...latestByReviewer.entries()].filter(([reviewer]) => reviewer !== authorLogin);
  if (independentReviews.some(([,review]) => review.state === "CHANGES_REQUESTED")) {
    return {status:"FAIL",merge_safe:false,reasons:["the latest review from an independent reviewer requests changes"],evidence:{}};
  }
  const approvedBy = new Set(independentReviews
    .filter(([,review]) => review.state === "APPROVED")
    .map(([reviewer]) => reviewer));
  if (approvedBy.size < requiredApprovals) {
    return blocked("required independent human approvals are not present",{
      approval_count:approvedBy.size,required_approvals:requiredApprovals,
      pr_author_excluded:true,latest_review_per_reviewer:true
    });
  }

  return {
    status:"PASS",
    merge_safe:true,
    reasons:[],
    evidence:{
      pull_request_number:pullRequest.number ?? null,
      head:pullRequest.head,
      base:pullRequest.base,
      required_checks:requiredCheckNames,
      passed_checks:requiredCheckNames.length,
      approvals:approvedBy.size,
      required_approvals:requiredApprovals,
      pr_author_excluded:true,
      latest_review_per_reviewer:true,
      mergeable:true
    }
  };
}
