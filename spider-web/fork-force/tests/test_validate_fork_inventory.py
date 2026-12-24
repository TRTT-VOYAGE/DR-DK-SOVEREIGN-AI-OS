"""Unit tests for the offline FORK_FORCE manifest validator."""

from __future__ import annotations

import copy
import json
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
VALIDATION_DIR = HERE.parent / "validation"
sys.path.insert(0, str(VALIDATION_DIR))

from validate_fork_inventory import MANIFEST_PATH, validate_manifest  # noqa: E402


class ForkInventoryValidationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    def test_committed_manifest_passes(self) -> None:
        self.assertEqual(validate_manifest(self.manifest), [])

    def test_search_count_reconciliation_is_enforced(self) -> None:
        data = copy.deepcopy(self.manifest)
        data["search_snapshot"]["non_fork_result_count"] = 105
        errors = validate_manifest(data)
        self.assertTrue(any("non_fork_result_count" in error for error in errors))
        self.assertTrue(any("inclusive minus non-fork" in error for error in errors))

    def test_duplicate_repository_name_is_rejected(self) -> None:
        data = copy.deepcopy(self.manifest)
        data["repositories"][1]["repository"] = data["repositories"][0]["repository"]
        errors = validate_manifest(data)
        self.assertTrue(any("full names must be unique" in error for error in errors))

    def test_duplicate_repository_id_is_rejected(self) -> None:
        data = copy.deepcopy(self.manifest)
        data["repositories"][1]["repository_id"] = data["repositories"][0]["repository_id"]
        errors = validate_manifest(data)
        self.assertTrue(any("IDs must be unique" in error for error in errors))

    def test_runtime_enablement_is_rejected(self) -> None:
        data = copy.deepcopy(self.manifest)
        data["repositories"][0]["runtime_enabled"] = True
        errors = validate_manifest(data)
        self.assertTrue(any("runtime_enabled must remain false" in error for error in errors))

    def test_write_permission_is_rejected(self) -> None:
        data = copy.deepcopy(self.manifest)
        data["repositories"][0]["permitted_operations"] = ["inspect", "dry_run", "write"]
        errors = validate_manifest(data)
        self.assertTrue(any("permitted_operations must be exactly" in error for error in errors))

    def test_private_or_nonfork_row_is_rejected(self) -> None:
        data = copy.deepcopy(self.manifest)
        data["repositories"][0]["visibility"] = "private"
        data["repositories"][0]["fork"] = False
        errors = validate_manifest(data)
        self.assertTrue(any("fork must remain true" in error for error in errors))
        self.assertTrue(any("public row count does not match" in error for error in errors))
        self.assertTrue(any("private row count does not match" in error for error in errors))

    def test_production_activation_is_rejected(self) -> None:
        data = copy.deepcopy(self.manifest)
        data["boundaries"]["production_activation"] = True
        errors = validate_manifest(data)
        self.assertTrue(any("production_activation" in error for error in errors))

    def test_extra_fields_fail_closed(self) -> None:
        data = copy.deepcopy(self.manifest)
        data["repositories"][0]["unexpected"] = "not-allowed"
        errors = validate_manifest(data)
        self.assertTrue(any("unexpected keys" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
