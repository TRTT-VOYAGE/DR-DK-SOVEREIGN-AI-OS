"""Deterministic local-only compute routing with fail-closed defaults."""

from __future__ import annotations

from .contracts import ComputeCapabilities, ComputePolicy, ComputeRequest, DataClass, RouteDecision


def decide_route(
    request: ComputeRequest,
    capabilities: ComputeCapabilities,
    policy: ComputePolicy | None = None,
    *,
    provider_status: str = "approved_disabled",
) -> RouteDecision:
    """Choose an eligible local route; never discovers or selects cloud providers."""
    active_policy = policy or ComputePolicy()
    reason = "ALLOWED_LOCAL_ROUTE"
    allowed = True
    route = "local_ollama"
    accelerator_hint = "CPU_ONLY"

    if not active_policy.runtime_enabled:
        allowed, reason = False, "RUNTIME_DISABLED"
    elif not active_policy.local_provider_enabled or provider_status != "active":
        allowed, reason = False, "LOCAL_PROVIDER_NOT_ACTIVE"
    elif request.data_class is DataClass.RESTRICTED:
        allowed, reason = False, "RESTRICTED_DATA_BLOCKED"
    elif request.data_class not in active_policy.allowed_data_classes:
        allowed, reason = False, "DATA_CLASS_NOT_ALLOWED"
    elif request.estimated_cost_usd > active_policy.max_cost_usd:
        allowed, reason = False, "COST_LIMIT_EXCEEDED"
    elif request.requires_gpu and (not capabilities.gpu_detected or not active_policy.allow_local_gpu):
        allowed, reason = False, "LOCAL_GPU_UNAVAILABLE_OR_NOT_APPROVED"
    elif capabilities.gpu_detected and active_policy.allow_local_gpu:
        accelerator_hint = "GPU_AVAILABLE_USAGE_NOT_VERIFIED"

    if not allowed:
        route = "blocked"
        accelerator_hint = "NONE"

    return RouteDecision(
        request_id=request.request_id,
        allowed=allowed,
        route=route,
        reason_code=reason,
        accelerator_hint=accelerator_hint,
        policy_version=active_policy.policy_version,
    )
