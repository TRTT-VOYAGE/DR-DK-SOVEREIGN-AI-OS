from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIT = ROOT / "evidence" / "parent-source-license-audit-2026-12-24.json"
SPEC = importlib.util.spec_from_file_location(
    "validate_fork_metadata_audit",
    ROOT / "validation" / "validate_fork_metadata_audit.py",
)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


class ForkMetadataAuditTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fixture = json.loads(AUDIT.read_text(encoding="utf-8"))

    def test_complete_audit_passes(self):
        self.assertEqual(MODULE.validate_audit(copy.deepcopy(self.fixture)), [])

    def test_count_mismatch_fails(self):
        data = copy.deepcopy(self.fixture)
        data["counts"]["fetched"] = 331
        self.assertTrue(any("counts.fetched" in e for e in MODULE.validate_audit(data)))

    def test_duplicate_repository_fails(self):
        data = copy.deepcopy(self.fixture)
        data["rows"][1]["repository"] = data["rows"][0]["repository"]
        self.assertTrue(any("repository names must be unique" in e for e in MODULE.validate_audit(data)))

    def test_noassertion_must_not_be_treated_as_approved_metadata(self):
        data = copy.deepcopy(self.fixture)
        row = next(r for r in data["rows"] if r["repository_license"] and r["repository_license"].get("spdx_id") == "NOASSERTION")
        row["repository_license_status"] = "METADATA_PRESENT"
        self.assertTrue(any("repository_license_status must be UNRESOLVED_NOASSERTION" in e for e in MODULE.validate_audit(data)))

    def test_runtime_or_provenance_cannot_be_promoted(self):
        data = copy.deepcopy(self.fixture)
        data["rows"][0]["runtime_enabled"] = True
        self.assertTrue(any("runtime_enabled must remain false" in e for e in MODULE.validate_audit(data)))


if __name__ == "__main__":
    unittest.main()
