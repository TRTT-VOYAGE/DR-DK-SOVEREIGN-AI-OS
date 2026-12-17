"""Read-only adapter over the repository's existing local compute probe."""

from __future__ import annotations

from typing import Any

try:
    from operations.scripts.compute_readiness_probe import build_report
except ModuleNotFoundError:
    from scripts.compute_readiness_probe import build_report

from .contracts import ComputeCapabilities


def read_local_capabilities() -> tuple[ComputeCapabilities, dict[str, Any]]:
    """Return local CPU/RAM/GPU facts and the source report without uploading it."""
    report = build_report()
    cpu = report.get("cpu", {})
    memory = report.get("memory", {})
    gpu = report.get("gpu", {})
    devices = gpu.get("devices", []) if isinstance(gpu, dict) else []
    safe_devices = tuple(item for item in devices if isinstance(item, dict))
    cores = cpu.get("logical_cores") if isinstance(cpu, dict) else None
    ram = memory.get("system_ram_bytes") if isinstance(memory, dict) else None
    capabilities = ComputeCapabilities(
        logical_cpu_cores=cores if isinstance(cores, int) and cores > 0 else None,
        system_ram_bytes=ram if isinstance(ram, int) and ram > 0 else None,
        gpu_devices=safe_devices,
    )
    return capabilities, report
