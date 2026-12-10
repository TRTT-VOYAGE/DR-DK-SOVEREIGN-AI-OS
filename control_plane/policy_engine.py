#!/usr/bin/env python3
"""DR-DK control-plane policy primitives."""

from __future__ import annotations

from datetime import datetime
from pathlib import Path, PurePosixPath
from typing import Iterable


SAFE_TASK_TYPES = {"inspect", "dry_run", "plan", "build", "test", "docs", "content_draft"}
SAFE_APPROVAL_LEVELS = {"read_only", "feature_branch", "draft_pr", "merge", "publish", "deploy"}


class PolicyDecision:
    def __init__(self, decision: str, reasons: Iterable[str] = ()):
        self.decision = decision
        self.reasons = list(reasons)

    def to_dict(self) -> dict:
        return {"decision": self.decision, "reasons": self.reasons}


def _validate_scope(scope: object) -> list[str]:
    """Accept explicit repository-relative POSIX paths without normalizing traversal."""
    if not isinstance(scope, list) or not scope:
        raise ValueError("Scope must be a non-empty explicit path list")

    normalized: list[str] = []
    seen: set[str] = set()
    for entry in scope:
        if not isinstance(entry, str) or not entry or len(entry) > 240:
            raise ValueError("Each scope entry must be a non-empty path of at most 240 characters")
        if (
            "\\" in entry
            or "\x00" in entry
            or entry.startswith("/")
            or ":" in entry
            or "//" in entry
        ):
            raise ValueError("Scope paths must be safe repository-relative POSIX paths")

        parts = entry.split("/")
        if parts[-1] == "":
            parts = parts[:-1]  # A trailing slash denotes a directory scope.
        if not parts or any(part in {"", ".", ".."} for part in parts):
            raise ValueError("Scope paths cannot contain empty, dot or parent-directory segments")

        path = PurePosixPath(entry)
        if path.is_absolute() or path.as_posix() in {"", "."}:
            raise ValueError("Scope paths must be repository-relative")
        canonical = path.as_posix().rstrip("/")
        if canonical in seen:
            raise ValueError("Scope paths must not contain duplicates")
        seen.add(canonical)
        normalized.append(entry)
    return normalized


class ControlPlanePolicy:
    def __init__(self, registry: dict, contracts_dir: str | Path = "contracts"):
        self.registry = registry
        self.contracts_dir = Path(contracts_dir)

    def validate_global_safety(self) -> list[str]:
        gates = self.registry.get("global_safety", {})
        required_false = (
            "delete_operations_enabled",
            "force_push_enabled",
            "default_branch_writes_allowed",
            "automatic_overwrite_allowed",
            "secret_values_accessed",
            "live_publishing_enabled",
            "production_deployment_enabled",
        )
        return [name for name in required_false if gates.get(name) is not False]

    def evaluate(self, envelope: dict) -> PolicyDecision:
        reasons = []
        if not isinstance(envelope, dict):
            return PolicyDecision("REJECTED", ["Task envelope must be an object"])

        unsafe = self.validate_global_safety()
        if unsafe:
            reasons.append("Global safety gates are not all false: " + ", ".join(unsafe))

        required = (
            "request_id", "actor", "target_repository", "base_branch", "task_type",
            "scope", "acceptance_criteria", "approval_level", "idempotency_key", "requested_at",
        )
        missing = [name for name in required if not envelope.get(name)]
        if missing:
            reasons.append("Missing required fields: " + ", ".join(missing))

        task_type = envelope.get("task_type")
        if task_type not in SAFE_TASK_TYPES:
            reasons.append("Unsupported task_type")

        approval = envelope.get("approval_level")
        if approval not in SAFE_APPROVAL_LEVELS:
            reasons.append("Unsupported approval_level")

        if approval in {"merge", "publish", "deploy"}:
            reasons.append("Protected approval_level requires explicit separate Owner authorization")

        # base_branch is the PR target, not the branch receiving writes.
        # It is valid (and expected) for a reviewed PR to target main/master/develop.
        # Any write-capable proposal must instead name a distinct feature/* branch.
        base_branch = envelope.get("base_branch")
        feature_branch = envelope.get("feature_branch")
        protected_branches = {"main", "master", "develop"}

        if approval in {"feature_branch", "draft_pr"}:
            if not isinstance(feature_branch, str) or not feature_branch.startswith("feature/"):
                reasons.append("Feature-branch writes require a feature/* branch")
            else:
                parts = feature_branch.split("/")
                invalid_ref = (
                    feature_branch.lower() in protected_branches
                    or feature_branch == base_branch
                    or any(part in {"", ".", ".."} for part in parts)
                    or any(part.endswith(".lock") for part in parts)
                    or feature_branch.endswith(("/", "."))
                    or ".." in feature_branch
                )
                if invalid_ref:
                    reasons.append("Feature branch must be a safe, distinct feature/* ref; protected or path-like refs are forbidden")
        elif feature_branch:
            parts = feature_branch.split("/") if isinstance(feature_branch, str) else []
            if (
                not isinstance(feature_branch, str)
                or not feature_branch.startswith("feature/")
                or any(part in {"", ".", ".."} for part in parts)
                or any(part.endswith(".lock") for part in parts)
                or feature_branch.endswith(("/", "."))
                or ".." in feature_branch
            ):
                reasons.append("Optional feature_branch must be a safe feature/* ref")

        target = envelope.get("target_repository")
        records = self.registry.get("repository_records", [])
        matches = [r for r in records if isinstance(r, dict) and r.get("repository") == target]
        if len(matches) != 1:
            reasons.append("Target repository is unknown or duplicated; no route created")
        else:
            record = matches[0]
            if record.get("runtime_enabled") is not False:
                reasons.append("Target repository runtime must remain disabled")
            allowed = record.get("allowed_operations", [])
            if not isinstance(allowed, list) or task_type not in allowed:
                reasons.append("Task type is not allowed for target repository")

        try:
            _validate_scope(envelope.get("scope"))
        except ValueError as exc:
            reasons.append(str(exc))

        criteria = envelope.get("acceptance_criteria")
        if not isinstance(criteria, list) or not criteria or any(not isinstance(item, str) or not item.strip() for item in criteria):
            reasons.append("Acceptance criteria must be a non-empty testable string list")

        requested_at = envelope.get("requested_at")
        if requested_at:
            try:
                datetime.strptime(requested_at, "%Y-%m-%dT%H:%M:%SZ")
            except (TypeError, ValueError):
                reasons.append("requested_at must be UTC ISO 8601 YYYY-MM-DDTHH:MM:SSZ")

        source_refs = envelope.get("source_refs", [])
        if not isinstance(source_refs, list) or any(not isinstance(ref, str) or not ref.startswith("https://") for ref in source_refs):
            reasons.append("source_refs must contain only HTTPS URLs")

        if reasons:
            return PolicyDecision("REJECTED", reasons)
        return PolicyDecision("ALLOWED_READ_ONLY" if approval == "read_only" else "AWAITING_STEP_APPROVAL", [
            "Global and repository allowlist checks passed",
            "No repository mutation or external action was performed",
        ])


# Backwards-compatible standalone helpers.
def evaluate_task(registry: dict, envelope: dict) -> dict:
    return ControlPlanePolicy(registry).evaluate(envelope).to_dict()
