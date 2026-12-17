"""Governed, provider-neutral compute orchestration foundation.

The package is disabled by default. It provides deterministic scheduling,
local capability reporting, fail-closed routing decisions and redacted evidence.
It does not provision infrastructure or activate model inference.
"""

from .contracts import (
    ComputeCapabilities,
    ComputePolicy,
    ComputeRequest,
    DataClass,
    RouteDecision,
    WorkUnit,
    WorkerLane,
)
from .orchestrator import ComputeOrchestrator
from .router import decide_route
from .scheduler import TaskOutcome, TaskScheduler
from .telemetry import EvidenceLedger, EvidenceRecord

__all__ = [
    "ComputeCapabilities",
    "ComputePolicy",
    "ComputeRequest",
    "ComputeOrchestrator",
    "DataClass",
    "EvidenceLedger",
    "EvidenceRecord",
    "RouteDecision",
    "TaskOutcome",
    "TaskScheduler",
    "WorkUnit",
    "WorkerLane",
    "decide_route",
]
