"""Read-only local CPU, RAM, GPU and VRAM capability probe.

No network access, package installation, driver changes, model downloads, or cloud
resource operations are performed. Output intentionally excludes hostnames,
usernames, serial numbers, GPU UUIDs and filesystem paths.
"""
from __future__ import annotations

import argparse
import csv
import io
import json
import os
import platform
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any, Callable

SCHEMA_VERSION = "1.1"
DRM_ROOT = Path("/sys/class/drm")
NVIDIA_QUERY = [
    "nvidia-smi",
    "--query-gpu=name,memory.total,driver_version",
    "--format=csv,noheader,nounits",
]


def _read_text(path: Path) -> str | None:
    try:
        return path.read_text(encoding="utf-8").strip()
    except (OSError, UnicodeError):
        return None


def _memory_bytes(value: str | None) -> int | None:
    if not value:
        return None
    match = re.fullmatch(r"\s*(\d+(?:\.\d+)?)\s*(B|KB|MB|GB|KIB|MIB|GIB)?\s*", value, re.I)
    if not match:
        return None
    amount = float(match.group(1))
    unit = (match.group(2) or "B").upper()
    multiplier = {
        "B": 1, "KB": 1000, "MB": 1000**2, "GB": 1000**3,
        "KIB": 1024, "MIB": 1024**2, "GIB": 1024**3,
    }[unit]
    return int(amount * multiplier)


def _system_memory_bytes(system: str, sysconf: Callable | None = None) -> int | None:
    sysconf = sysconf or getattr(os, "sysconf", None)
    if sysconf is None:
        return None
    if system == "Linux":
        text = _read_text(Path("/proc/meminfo"))
        if text:
            match = re.search(r"^MemTotal:\s+(\d+)\s+kB$", text, re.M)
            if match:
                return int(match.group(1)) * 1024
    try:
        pages = sysconf("SC_PHYS_PAGES")
        page_size = sysconf("SC_PAGE_SIZE")
        if isinstance(pages, int) and isinstance(page_size, int) and pages > 0 and page_size > 0:
            return pages * page_size
    except (OSError, ValueError, TypeError, AttributeError):
        pass
    return None


def _run_readonly(command: list[str], timeout: float = 4.0) -> str | None:
    """Run one fixed, read-only local diagnostic command; never invoke a shell."""
    executable = shutil.which(command[0])
    if not executable:
        return None
    try:
        completed = subprocess.run(
            [executable, *command[1:]],
            check=False,
            capture_output=True,
            text=True,
            timeout=timeout,
            shell=False,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    if completed.returncode != 0:
        return None
    return completed.stdout



ANDROID_GPU_PATHS = (
    Path("/sys/class/kgsl/kgsl-3d0/gpu_model"),
    Path("/sys/class/kgsl/kgsl-3d0/device/gpu_model"),
    Path("/sys/class/misc/mali0/device/gpuinfo"),
    Path("/sys/class/misc/mali0/device/gpu_model"),
)


def _is_android() -> bool:
    """Detect Android/Termux without reading device identifiers."""
    return bool(
        os.environ.get("ANDROID_ROOT")
        or os.environ.get("ANDROID_DATA")
        or shutil.which("getprop")
    )


def _safe_getprop(key: str, runner: Callable[[list[str], float], str | None] = _run_readonly) -> str | None:
    allowed = {
        "ro.build.version.release",
        "ro.build.version.sdk",
        "ro.product.cpu.abi",
        "ro.soc.model",
        "ro.board.platform",
        "ro.hardware.egl",
        "ro.hardware.vulkan",
    }
    if key not in allowed:
        return None
    value = runner(["getprop", key], 2.0)
    if not value:
        return None
    cleaned = " ".join(value.split())
    return cleaned[:120] or None


def collect_android_metadata(
    runner: Callable[[list[str], float], str | None] = _run_readonly,
) -> dict[str, str] | None:
    if not _is_android():
        return None
    keys = {
        "android_version": "ro.build.version.release",
        "android_sdk": "ro.build.version.sdk",
        "cpu_abi": "ro.product.cpu.abi",
        "soc_model": "ro.soc.model",
        "board_platform": "ro.board.platform",
    }
    result = {name: value for name, key in keys.items() if (value := _safe_getprop(key, runner))}
    return result or {"platform": "Android/Termux"}


def _android_vendor(name: str) -> str:
    lowered = name.lower()
    if "adreno" in lowered or "qualcomm" in lowered:
        return "Qualcomm"
    if "mali" in lowered or "arm" in lowered:
        return "ARM"
    if "powervr" in lowered or "imagination" in lowered:
        return "Imagination"
    if "xclipse" in lowered or "samsung" in lowered:
        return "Samsung"
    return "UNKNOWN"


def collect_android_gpu_devices(
    runner: Callable[[list[str], float], str | None] = _run_readonly,
    root: Path = Path("/"),
) -> list[dict[str, Any]]:
    """Read known Android GPU model nodes; never infer shared RAM as VRAM."""
    candidates = [root / path.relative_to("/") for path in ANDROID_GPU_PATHS]
    platform_root = root / "sys/devices/platform"
    try:
        for pattern in ("*kgsl*/gpu_model", "*mali*/gpu_model", "*mali*/gpuinfo"):
            candidates.extend(platform_root.glob(pattern))
    except OSError:
        pass

    seen: set[str] = set()
    devices: list[dict[str, Any]] = []
    for path in candidates:
        value = _read_text(path)
        if not value:
            continue
        name = " ".join(value.split())[:160]
        if name in seen:
            continue
        seen.add(name)
        devices.append({
            "vendor": _android_vendor(name),
            "name": name,
            "vram_bytes": None,
            "driver_version": None,
            "source": "android-sysfs",
        })

    if not devices:
        for key in ("ro.hardware.egl", "ro.hardware.vulkan"):
            value = _safe_getprop(key, runner)
            if value and value.lower() not in {"default", "unknown", "null"}:
                name = value[:160]
                if name not in seen:
                    seen.add(name)
                    devices.append({
                        "vendor": _android_vendor(name),
                        "name": name,
                        "vram_bytes": None,
                        "driver_version": None,
                        "source": "android-system-property",
                    })
    return devices


def parse_nvidia_smi_csv(output: str) -> list[dict[str, Any]]:
    devices: list[dict[str, Any]] = []
    for row in csv.reader(io.StringIO(output), skipinitialspace=True):
        if len(row) < 3:
            continue
        name, memory, driver = (item.strip() for item in row[:3])
        if not name or name.upper() in {"N/A", "[N/A]"}:
            continue
        try:
            vram_mib = int(float(memory))
        except (TypeError, ValueError):
            vram_mib = None
        devices.append({
            "vendor": "NVIDIA",
            "name": name,
            "vram_bytes": vram_mib * 1024 * 1024 if vram_mib is not None and vram_mib >= 0 else None,
            "driver_version": driver if driver and driver.upper() != "N/A" else None,
            "source": "nvidia-smi",
        })
    return devices


def _linux_drm_gpus(root: Path = DRM_ROOT) -> list[dict[str, Any]]:
    devices: list[dict[str, Any]] = []
    try:
        cards = sorted(root.glob("card[0-9]*"))
    except OSError:
        return devices
    vendor_names = {"0x10de": "NVIDIA", "0x1002": "AMD", "0x8086": "Intel"}
    for card in cards:
        device = card / "device"
        vendor_id = (_read_text(device / "vendor") or "").lower()
        vendor = vendor_names.get(vendor_id)
        if vendor is None:
            continue
        name = _read_text(device / "product_name")
        if not name:
            name = {"NVIDIA": "NVIDIA GPU (model unknown)", "AMD": "AMD GPU (model unknown)",
                    "Intel": "Intel GPU (model unknown)"}[vendor]
        vram = _read_text(device / "mem_info_vram_total")
        try:
            vram_bytes = int(vram) if vram is not None else None
            if vram_bytes is not None and vram_bytes < 0:
                vram_bytes = None
        except ValueError:
            vram_bytes = None
        devices.append({
            "vendor": vendor,
            "name": name[:160],
            "vram_bytes": vram_bytes,
            "driver_version": None,
            "source": "linux-sysfs",
        })
    return devices


def _macos_gpus(runner: Callable[[list[str], float], str | None] = _run_readonly) -> list[dict[str, Any]]:
    output = runner(["system_profiler", "SPDisplaysDataType", "-json"], 5.0)
    if not output:
        return []
    try:
        payload = json.loads(output)
    except json.JSONDecodeError:
        return []
    rows = payload.get("SPDisplaysDataType", [])
    devices: list[dict[str, Any]] = []
    for row in rows if isinstance(rows, list) else []:
        if not isinstance(row, dict):
            continue
        name = row.get("sppci_model") or row.get("_name") or row.get("spdisplays_device-name")
        if not isinstance(name, str) or not name.strip():
            continue
        vendor = "Apple" if "apple" in name.lower() or "apple" in str(row.get("spdisplays_vendor", "")).lower() else "UNKNOWN"
        vram_text = row.get("spdisplays_vram") or row.get("spdisplays_vram_shared")
        vram_bytes = _memory_bytes(str(vram_text)) if vram_text else None
        devices.append({
            "vendor": vendor,
            "name": name.strip()[:160],
            "vram_bytes": vram_bytes,
            "driver_version": None,
            "source": "system_profiler",
        })
    return devices


def collect_gpu_devices(system: str | None = None,
                        runner: Callable[[list[str], float], str | None] = _run_readonly,
                        drm_root: Path = DRM_ROOT) -> list[dict[str, Any]]:
    current = system or platform.system()
    if current == "Linux" and _is_android():
        android_devices = collect_android_gpu_devices(runner)
        if android_devices:
            return android_devices
    if current == "Darwin":
        devices = _macos_gpus(runner)
        if devices:
            return devices
    nvidia_output = runner(NVIDIA_QUERY, 4.0)
    nvidia_devices = parse_nvidia_smi_csv(nvidia_output) if nvidia_output else []
    if nvidia_devices:
        return nvidia_devices
    if current == "Linux":
        return _linux_drm_gpus(drm_root)
    return []


def build_report(system: str | None = None,
                 cpu_count: int | None = None,
                 memory_bytes: int | None = None,
                 gpus: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    current = system or platform.system()
    logical_cpus = cpu_count if cpu_count is not None else os.cpu_count()
    memory = memory_bytes if memory_bytes is not None else _system_memory_bytes(current)
    devices = gpus if gpus is not None else collect_gpu_devices(current)
    android_metadata = collect_android_metadata() if current == "Linux" and _is_android() else None
    return {
        "schema_version": SCHEMA_VERSION,
        "probe": "local-compute-readiness",
        "mode": "read_only",
        "network_access": False,
        "runtime_enabled": False,
        "system": {"os": "Android" if android_metadata is not None else current,
                   "architecture": platform.machine() or "UNKNOWN"},
        **({"android": android_metadata} if android_metadata is not None else {}),
        "cpu": {
            "logical_cores": logical_cpus if isinstance(logical_cpus, int) and logical_cpus > 0 else None,
            "processor": (platform.processor() or None),
        },
        "memory": {"system_ram_bytes": memory},
        "gpu": {
            "status": "DETECTED" if devices else "UNKNOWN",
            "devices": devices,
            "note": None if devices else "No supported local GPU information was available; this is not proof that no GPU exists.",
        },
        "limitations": [
            "GPU and VRAM visibility depends on the local OS, driver and available read-only utilities.",
            "Shared system memory is not reported as dedicated VRAM.",
            "A GitHub-hosted CI result does not describe the Owner's physical device.",
            "This report is local output only; it is not uploaded or transmitted.",
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Read-only local CPU/RAM/GPU/VRAM readiness probe")
    parser.add_argument("--json", action="store_true", help="emit compact JSON")
    args = parser.parse_args()
    report = build_report()
    print(json.dumps(report, indent=None if args.json else 2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
