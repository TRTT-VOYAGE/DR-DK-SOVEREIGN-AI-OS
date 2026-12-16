# Local Compute Readiness Probe

- **System:** DR-DK SOVEREIGN AI OS
- **Owner:** Abu Taher
- **Implementation:** `operations/scripts/compute_readiness_probe.py`
- **Mode:** Read-only, local execution only
- **Runtime activation:** Not authorized; `runtime_enabled = false`

## Purpose

Collect a small, privacy-conscious snapshot of locally visible CPU, system RAM, GPU and dedicated VRAM capabilities. The probe helps determine which local compute paths may be technically available; it is not a benchmark, compatibility guarantee or runtime activation.

## Run locally

From the repository root:

```bash
python operations/scripts/compute_readiness_probe.py
python operations/scripts/compute_readiness_probe.py --json
```

The script uses Python's standard library only. It does not require installation of packages, drivers or models.

## Detection sources

- CPU: Python/platform metadata and logical processor count.
- System RAM: Linux `/proc/meminfo`, with a POSIX `sysconf` fallback.
- NVIDIA: fixed read-only `nvidia-smi` query for GPU name, total memory and driver version.
- Linux AMD / Intel / NVIDIA fallback: DRM sysfs device metadata, including dedicated VRAM only when the kernel exposes it.
- macOS: `system_profiler SPDisplaysDataType -json` when available.
- Other platforms: CPU/RAM may be reported; GPU status remains `UNKNOWN` when no supported source is available.

The probe does not equate shared system memory with dedicated VRAM. It does not query serial numbers, GPU UUIDs, hostnames, usernames or filesystem paths. It does not enumerate network devices or contact external endpoints.

## Output semantics

- `DETECTED`: one or more local GPU records were returned by a supported source.
- `UNKNOWN`: the probe could not obtain supported GPU metadata. This does not mean the device has no GPU.
- A missing VRAM value remains JSON `null`; no capacity is inferred.
- Driver or tool absence is not treated as a fatal error.

## Safety boundary

- No network calls, telemetry upload or external data transfer.
- No shell invocation; the optional diagnostics are fixed commands executed without a shell and with short timeouts.
- No driver installation, device configuration, model download, inference, cloud API, cloud GPU provisioning, paid resource or secret access.
- The script does not change `model-providers.json`, activate Ollama, or change `runtime_enabled`.
- Output stays on the machine where the command is run unless the Owner chooses to share it.

## Validation

Run deterministic tests:

```bash
python -m unittest operations.tests.test_compute_readiness_probe -v
```

GitHub Actions can test parsers, fail-closed behavior and output shape. It cannot verify the Owner's physical hardware. Local hardware detection therefore remains **NOT TESTED** until the Owner runs the command on the target device.

## Limitations

GPU discovery depends on the OS, kernel interfaces, installed read-only utilities and driver visibility. Some integrated GPUs expose shared memory rather than dedicated VRAM; that value is intentionally not relabeled as VRAM. NVIDIA driver version is informational only and does not establish compatibility with any model.

This probe reports hardware facts only. It does not decide which model will fit, download a model, enable inference or authorize cloud fallback.
