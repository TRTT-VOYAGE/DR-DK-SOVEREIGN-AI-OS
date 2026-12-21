import unittest
from pathlib import Path

from scripts.dispatch_owned_forks import DEFAULT_TARGET_SCOPE as DISPATCH_DEFAULT_SCOPE, validate_registry_enrollment
from scripts.rollout_worker_receivers import (
    DEFAULT_TARGET_SCOPE as ROLLOUT_DEFAULT_SCOPE,
    validate_registry_enrollment as ROLLOUT_VALIDATE_REGISTRY_ENROLLMENT,
    REGISTRY_PATH as ROLLOUT_REGISTRY_PATH,
)
from scripts.dispatch_owned_forks import validate_registry_enrollment as DISPATCH_VALIDATE_REGISTRY_ENROLLMENT


def approved_record(name="TRTT-VOYAGE/opencv"):
    return {
        "repository": name,
        "is_fork": True,
        "integration_status": "enrolled",
        "runtime_enabled": True,
        "allowed_operations": ["inspect", "health_audit_pr"],
        "origin_and_license_review": "passed",
        "permissions_review": "passed",
        "security_review": "passed",
        "capability_contract": "passed",
    }


class FleetDispatchEnrollmentTests(unittest.TestCase):
    def test_dispatch_and_rollout_resolve_the_canonical_governance_registry(self):
        expected = Path(__file__).resolve().parents[2] / "governance" / "registry" / "repositories.json"
        self.assertEqual(DISPATCH_REGISTRY_PATH, expected)
        self.assertEqual(ROLLOUT_REGISTRY_PATH, expected)
        self.assertTrue(expected.is_file())

    def test_both_dispatch_entrypoints_default_to_single_repo(self):
        self.assertEqual(DISPATCH_DEFAULT_SCOPE, "SINGLE_REPO")
        self.assertEqual(ROLLOUT_DEFAULT_SCOPE, "SINGLE_REPO")

    def test_dispatch_and_rollout_share_the_same_enrollment_gate(self):
        self.assertIs(DISPATCH_VALIDATE_REGISTRY_ENROLLMENT, ROLLOUT_VALIDATE_REGISTRY_ENROLLMENT)

    def test_blocks_receiver_rollout_for_discovered_repository(self):
        record = approved_record()
        record["integration_status"] = "discovered_not_enrolled"
        with self.assertRaisesRegex(ValueError, "not explicitly enrolled"):
            ROLLOUT_VALIDATE_REGISTRY_ENROLLMENT(
                "SINGLE_REPO",
                [{"full_name": "TRTT-VOYAGE/opencv"}],
                {"repository_records": [record]},
            )

    def test_allows_a_single_explicitly_reviewed_canary(self):
        registry = {"inventory_complete": False, "repository_records": [approved_record()]}
        validate_registry_enrollment(
            "SINGLE_REPO",
            [{"full_name": "TRTT-VOYAGE/opencv"}],
            registry,
        )

    def test_blocks_discovered_but_not_enrolled_repository(self):
        record = approved_record()
        record["integration_status"] = "discovered_not_enrolled"
        registry = {"repository_records": [record]}
        with self.assertRaisesRegex(ValueError, "not explicitly enrolled"):
            validate_registry_enrollment(
                "SINGLE_REPO",
                [{"full_name": "TRTT-VOYAGE/opencv"}],
                registry,
            )

    def test_blocks_repo_without_all_review_gates(self):
        record = approved_record()
        record["security_review"] = "required"
        registry = {"repository_records": [record]}
        with self.assertRaisesRegex(ValueError, "security_review=passed"):
            validate_registry_enrollment(
                "SINGLE_REPO",
                [{"full_name": "TRTT-VOYAGE/opencv"}],
                registry,
            )

    def test_blocks_fleet_dispatch_when_inventory_is_incomplete(self):
        registry = {
            "inventory_complete": False,
            "inventory_count": 1,
            "repository_records": [approved_record()],
        }
        with self.assertRaisesRegex(ValueError, "inventory_complete=true"):
            validate_registry_enrollment(
                "ALL_OWNED_FORKS",
                [{"full_name": "TRTT-VOYAGE/opencv"}],
                registry,
            )

    def test_blocks_fleet_dispatch_when_registered_fork_set_differs(self):
        registry = {
            "inventory_complete": True,
            "inventory_count": 1,
            "repository_records": [approved_record()],
        }
        with self.assertRaisesRegex(ValueError, "exactly match"):
            validate_registry_enrollment(
                "ALL_OWNED_FORKS",
                [
                    {"full_name": "TRTT-VOYAGE/opencv"},
                    {"full_name": "TRTT-VOYAGE/another-fork"},
                ],
                registry,
            )

    def test_blocks_duplicate_rollout_targets(self):
        registry = {"repository_records": [approved_record()]}
        target = {"full_name": "TRTT-VOYAGE/opencv"}
        with self.assertRaisesRegex(ValueError, "duplicate repository targets"):
            validate_registry_enrollment("SINGLE_REPO", [target, target], registry)

    def test_blocks_foreign_owner_rollout_target(self):
        registry = {"repository_records": [approved_record()]}
        with self.assertRaisesRegex(ValueError, "canonical TRTT-VOYAGE repository name"):
            validate_registry_enrollment(
                "SINGLE_REPO",
                [{"full_name": "someone-else/opencv"}],
                registry,
            )

    def test_batch_10_requires_complete_live_inventory_and_exact_slice(self):
        record = approved_record()
        target = {"full_name": "TRTT-VOYAGE/opencv", "name": "opencv"}
        registry = {
            "inventory_complete": True,
            "inventory_count": 1,
            "repository_records": [record],
        }
        validate_registry_enrollment(
            "BATCH_10",
            [target],
            registry,
            all_targets=[target],
            batch_index=0,
        )
        with self.assertRaisesRegex(ValueError, "complete live owned-fork inventory"):
            validate_registry_enrollment("BATCH_10", [target], registry, batch_index=0)

    def test_blocks_batch_10_when_live_inventory_differs_from_registry(self):
        record = approved_record()
        target = {"full_name": "TRTT-VOYAGE/opencv", "name": "opencv"}
        other = {"full_name": "TRTT-VOYAGE/other", "name": "other"}
        registry = {
            "inventory_complete": True,
            "inventory_count": 1,
            "repository_records": [record],
        }
        with self.assertRaisesRegex(ValueError, "does not exactly match"):
            validate_registry_enrollment(
                "BATCH_10",
                [target],
                registry,
                all_targets=[target, other],
                batch_index=0,
            )

    def test_blocks_unregistered_target(self):
        registry = {"repository_records": []}
        with self.assertRaisesRegex(ValueError, "no explicit registry enrollment"):
            validate_registry_enrollment(
                "SINGLE_REPO",
                [{"full_name": "TRTT-VOYAGE/opencv"}],
                registry,
            )


if __name__ == "__main__":
    unittest.main()
