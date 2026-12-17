"""Typed contracts for the DR-DK compute control plane.

Contracts intentionally exclude prompts, completions, credentials and file contents.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Mapping


_IDENTIFIER = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$")
MAX_CONCURRENCY = 8


class DataClass(str, Enum):
    PUBLIC = "PUBLIC"
    INTERNAL = "INTERNAL"
    CONFIDENTIAL = "CONFIDENTIAL"
    RESTRICTED = "RESTRICTED"


class WorkerLane(str, Enum):
    ARCHITECT = "architect"
    BUILDER = "builder"
    AUDITOR = "auditor"
    TESTER = "tester"
    INTEGRATOR = "integrator"
    GITOPS = "gitops"
    EVIDENCE = "evidence"


class WorkStatus(str, Enum):
    SUCCEEDED = "SUCCEEDED"
    FAILED = "FAILED"
    BLOCKED = "BLOCKED"


@dataclass(frozen=True)
class ComputeRequest:
    request_id: str
    data_class: DataClass
    requires_gpu: bool = False
    estimated_cost_usd: float = 0.0

    def __post_init__(self) -> None:
        if not _IDENTIFIER.fullmatch(self.request_id):
            raise ValueError("request_id must be a short stable identifier.")
        if not isinstance(self.data_class, DataClass):
            raise ValueError("data_class must be a DataClass value.")
        if not isinstance(self.requires_gpu, bool):
            raise ValueError("requires_gpu must be boolean.")
        if not math.isfinite(self.estimated_cost_usd) or self.estimated_cost_usd < 0:
            raise ValueError("estimated_cost_usd must be finite and non-negative.")


@dataclass(frozen=True)
class ComputeCapabilities:
    logical_cpu_cores: int | None = None
    system_ram_bytes: int | None = None
    gpu_devices: tuple[Mapping[str, Any], ...] = ()

    @property
    def gpu_detected(self) -> bool:
        return bool(self.gpu_devices)


@dataclass(frozen=True)
class ComputePolicy:
    """Safe defaults: no inference, provider calls, or paid compute are enabled."""

    runtime_enabled: bool = False
    local_provider_enabled: bool = False
    allowed_data_classes: tuple[DataClass, ...] = (DataClass.PUBLIC, DataClass.INTERNAL)
    max_cost_usd: float = 0.0
    max_concurrency: int = 1
    allow_local_gpu: bool = False
    policy_version: str = "1.0"

    def __post_init__(self) -> None:
        if not isinstance(self.runtime_enabled, bool) or not isinstance(self.local_provider_enabled, bool):
            raise ValueError("runtime and provider enablement flags must be boolean.")
        if not math.isfinite(self.max_cost_usd) or self.max_cost_usd < 0:
            raise ValueError("max_cost_usd must be finite and non-negative.")
        if not 1 <= self.max_concurrency <= MAX_CONCURRENCY:
            raise ValueError(f"max_concurrency must be between 1 and {MAX_CONCURRENCY}.")
        if not isinstance(self.allow_local_gpu, bool):
            raise ValueError("allow_local_gpu must be boolean.")
        if not self.policy_version or len(self.policy_version) > 32:
            raise ValueError("policy_version must contain 1–32 characters.")
        if DataClass.RESTRICTED in self.allowed_data_classes:
            raise ValueError("RESTRICTED data cannot be enabled by this local compute policy.")


@dataclass(frozen=True)
class RouteDecision:
    request_id: str
    allowed: bool
    route: str
    reason_code: str
    accelerator_hint: str
    policy_version: str


@dataclass(frozen=True)
class WorkUnit:
    work_id: str
    lane: WorkerLane
    handler_key: str
    dependencies: tuple[str, ...] = ()
    payload: Mapping[str, Any] = field(default_factory=dict)

    def __post_init__(self) -> None:
        if not _IDENTIFIER.fullmatch(self.work_id):
            raise ValueError("work_id must be a short stable identifier.")
        if not isinstance(self.lane, WorkerLane):
            raise ValueError("lane must be a WorkerLane value.")
        if not _IDENTIFIER.fullmatch(self.handler_key):
            raise ValueError("handler_key must be a short registered handler identifier.")
        if self.work_id in self.dependencies:
            raise ValueError("a work unit cannot depend on itself.")
        if len(set(self.dependencies)) != len(self.dependencies):
            raise ValueError("work unit dependencies must be unique.")
        if any(not _IDENTIFIER.fullmatch(item) for item in self.dependencies):
            raise ValueError("dependency identifiers must be short stable identifiers.")
        if not isinstance(self.payload, Mapping):
            raise ValueError("payload must be a mapping.")
