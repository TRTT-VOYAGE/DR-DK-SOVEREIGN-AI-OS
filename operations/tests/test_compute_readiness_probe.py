import json
import tempfile
import unittest
from unittest.mock import patch
from pathlib import Path

try:
    from scripts.compute_readiness_probe import (
        _android_vendor, _linux_drm_gpus, _memory_bytes, build_report, collect_android_gpu_devices, collect_android_metadata, parse_nvidia_smi_csv,
    )
except ModuleNotFoundError:
    from operations.scripts.compute_readiness_probe import (
        _android_vendor, _linux_drm_gpus, _memory_bytes, build_report,
        collect_android_gpu_devices, collect_android_metadata, parse_nvidia_smi_csv,
    )


class ComputeReadinessProbeTests(unittest.TestCase):
    def test_memory_parser_uses_binary_units_for_mib_and_gib(self):
        self.assertEqual(_memory_bytes("8192 MiB"), 8192 * 1024 * 1024)
        self.assertEqual(_memory_bytes("8 GiB"), 8 * 1024**3)
        self.assertIsNone(_memory_bytes("unknown"))

    def test_nvidia_smi_parser_returns_only_requested_safe_fields(self):
        devices = parse_nvidia_smi_csv(
            "NVIDIA RTX Example, 12288, 550.54\n"
            "NVIDIA Another GPU, [N/A], [N/A]\n"
        )
        self.assertEqual(len(devices), 2)
        self.assertEqual(devices[0]["vendor"], "NVIDIA")
        self.assertEqual(devices[0]["vram_bytes"], 12288 * 1024 * 1024)
        self.assertNotIn("uuid", devices[0])
        self.assertNotIn("serial", devices[0])

    def test_linux_drm_probe_reads_only_device_metadata(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            device = root / "card0" / "device"
            device.mkdir(parents=True)
            (device / "vendor").write_text("0x1002", encoding="utf-8")
            (device / "product_name").write_text("AMD Test Adapter", encoding="utf-8")
            (device / "mem_info_vram_total").write_text(str(4 * 1024**3), encoding="utf-8")
            devices = _linux_drm_gpus(root)
        self.assertEqual(len(devices), 1)
        self.assertEqual(devices[0]["vendor"], "AMD")
        self.assertEqual(devices[0]["name"], "AMD Test Adapter")
        self.assertEqual(devices[0]["vram_bytes"], 4 * 1024**3)


    def test_android_vendor_mapping_is_conservative(self):
        self.assertEqual(_android_vendor("Adreno 740"), "Qualcomm")
        self.assertEqual(_android_vendor("Mali-G710"), "ARM")
        self.assertEqual(_android_vendor("PowerVR Rogue"), "Imagination")
        self.assertEqual(_android_vendor("unknown renderer"), "UNKNOWN")

    def test_android_sysfs_gpu_model_does_not_invent_vram(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            gpu_model = root / "sys/class/kgsl/kgsl-3d0/gpu_model"
            gpu_model.parent.mkdir(parents=True)
            gpu_model.write_text("Adreno (TM) 740", encoding="utf-8")
            devices = collect_android_gpu_devices(root=root)
        self.assertEqual(len(devices), 1)
        self.assertEqual(devices[0]["vendor"], "Qualcomm")
        self.assertIsNone(devices[0]["vram_bytes"])
        self.assertEqual(devices[0]["source"], "android-sysfs")

    def test_android_metadata_reads_only_allowlisted_properties(self):
        values = {
            "ro.build.version.release": "15",
            "ro.build.version.sdk": "35",
            "ro.product.cpu.abi": "arm64-v8a",
            "ro.soc.model": "Example SoC",
            "ro.board.platform": "example-platform",
        }
        def fake_runner(command, timeout):
            return values.get(command[1], "")
        with patch.dict("os.environ", {"ANDROID_ROOT": "/system"}, clear=False):
            metadata = collect_android_metadata(runner=fake_runner)
        self.assertEqual(metadata["android_version"], "15")
        self.assertEqual(metadata["cpu_abi"], "arm64-v8a")
        self.assertNotIn("serial", json.dumps(metadata).lower())

    def test_missing_gpu_is_unknown_not_reported_as_absent(self):
        report = build_report(system="UnsupportedOS", cpu_count=4, memory_bytes=0, gpus=[])
        self.assertEqual(report["gpu"]["status"], "UNKNOWN")
        self.assertIn("not proof", report["gpu"]["note"])
        self.assertFalse(report["runtime_enabled"])
        self.assertFalse(report["network_access"])

    def test_report_does_not_contain_host_or_user_identifiers(self):
        report = build_report(system="TestOS", cpu_count=2, memory_bytes=1024, gpus=[])
        serialized = json.dumps(report).lower()
        for forbidden in ("hostname", "username", "serial_number", "gpu_uuid", "home_directory"):
            self.assertNotIn(forbidden, serialized)


if __name__ == "__main__":
    unittest.main()
