"""Composition root for governed compute decisions and bounded work-unit plans."""

from __future__ import annotations

from collections.abc import Callable, Mapping, Sequence
from typing import Any

from .contracts import ComputeCapabilities, ComputePolicy, ComputeRequest, RouteDecision, WorkUnit
from .router import decide_route
from .scheduler import TaskOutcome, TaskScheduler


class ComputeOrchestrator:
    """Coordinate preflight routing and in-process work units.

    Model inference, cloud APIs, GPU provisioning and GitHub mutations are
    intentionally outside this implementation. The runtime remains opt-in.
    """

    def __init__(
        self,
        capabilities: ComputeCapabilities,
        policy: ComputePolicy | None = None,
    ) -> None:
        self.capabilities = capabilities
        self.policy = policy or ComputePolicy()
        self.scheduler = TaskScheduler(max_concurrency=self.policy.max_concurrency)

    def preflight(self, request: ComputeRequest, *, provider_status: str = "approved_disabled") -> RouteDecision:
        return decide_route(request, self.capabilities, self.policy, provider_status=provider_status)

    def run_work_units(
        self,
        units: Sequence[WorkUnit],
        handlers: Mapping[str, Callable[[Mapping[str, Any]], Any]],
    ) -> tuple[TaskOutcome, ...]:
        """Run registered local handlers; callers own the handler allowlist."""
        return self.scheduler.run(units, handlers)
