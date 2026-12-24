import copy
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "operations/scripts"))
from validate_fork_force_inventory import validate_inventory


def fixture():
    rows = []
    for index, name in enumerate(("adk-go", "unsloth"), start=1):
        rows.append({
            "repository": f"TRTT-VOYAGE/{name}",
            "repository_id": 1000 + index,
            "fork": True,
            "visibility": "public",
            "default_branch": "main",
            "archived": False,
            "parent_repository": None,
            "source_repository": None,
            "parent_identity_status": "PENDING",
            "license_status": "PENDING",
            "provenance_status": "NOT_ASSESSED",
            "integration_status": "DISCOVERY_ONLY",
            "runtime_enabled": False,
            "permitted_operations": ["inspect", "dry_run"],
        })
    return {
        "schema_version": "1.0.0",
        "registry_id": "TRTT-SPIDER-FORK-FORCE-20261224",
        "owner": "ABU TAHER",
        "search_snapshot": {
            "owner": "TRTT-VOYAGE",
            "inclusive_result_count": 3,
            "non_fork_result_count": 1,
            "fork_candidate_count": 2,
            "page_sizes": {"inclusive": [3], "non_fork": [1]},
        },
        "counts": {
            "fork_candidates": 2,
            "public": 2,
            "private": 0,
            "parent_metadata_pending": 2,
            "license_metadata_pending": 2,
        },
        "boundaries": {
            "inventory_class": "FORK_FORCE",
            "separate_from_104_public_targets": True,
            "repository_code_inspection": "NOT_STARTED",
            "parent_and_source_identity": "PENDING_PER_REPOSITORY",
            "license_and_provenance_review": "PENDING_PER_REPOSITORY",
            "runtime_enabled": False,
            "production_activation": False,
            "default_branch_writes": False,
            "permitted_operations": ["inspect", "dry_run"],
        },
        "repositories": rows,
    }


class ForkForceInventoryTests(unittest.TestCase):
    def test_valid_discovery_inventory_passes(self):
        self.assertEqual(validate_inventory(fixture()), [])

    def test_duplicate_repository_identity_fails(self):
        data = fixture()
        data["repositories"][1]["repository"] = data["repositories"][0]["repository"]
        self.assertIn("repository names must be unique (case-insensitive)", validate_inventory(data))

    def test_duplicate_repository_id_fails(self):
        data = fixture()
        data["repositories"][1]["repository_id"] = data["repositories"][0]["repository_id"]
        self.assertIn("repository IDs must be unique", validate_inventory(data))

    def test_runtime_activation_fails_closed(self):
        data = fixture()
        data["repositories"][0]["runtime_enabled"] = True
        self.assertTrue(any("runtime_enabled must remain false" in error for error in validate_inventory(data)))

    def test_write_operation_fails_closed(self):
        data = fixture()
        data["repositories"][0]["permitted_operations"] = ["inspect", "write"]
        self.assertTrue(any("permitted_operations must be exactly" in error for error in validate_inventory(data)))

    def test_count_mismatch_fails(self):
        data = fixture()
        data["counts"]["public"] = 1
        self.assertIn("counts.public does not reconcile with repository rows", validate_inventory(data))

    def test_fork_and_separation_boundaries_fail_closed(self):
        data = fixture()
        data["repositories"][0]["fork"] = False
        data["boundaries"]["separate_from_104_public_targets"] = False
        errors = validate_inventory(data)
        self.assertTrue(any(".fork must be true" in error for error in errors))
        self.assertIn("boundaries.separate_from_104_public_targets must equal True", errors)

    def test_real_332_row_manifest_passes(self):
        inventory_path = ROOT / "spider-web/fork-force/fork-inventory-2026-12-24.json"
        if not inventory_path.exists():
            self.skipTest("repository inventory is not present in this checkout")
        import json
        data = json.loads(inventory_path.read_text(encoding="utf-8"))
        self.assertEqual(validate_inventory(data), [])


if __name__ == "__main__":
    unittest.main()
