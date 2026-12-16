import json
import tempfile
import unittest
from pathlib import Path

try:
    from scripts.compute_readiness_probe import (
        _linux_drm_gpus, _memory_bytes, build_report, parse_nvidia_smi_csv,
    )
except ModuleNotFoundError:
    from operations.scripts.compute_readiness_probe import (
        _linux_drm_gpus, _memory_bytes, build_report, parse_nvidia_smi_csv,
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
