import unittest

from scripts.validate_engine_registry import validate


def valid_registry():
    record = {
        "repository": "TRTT-VOYAGE/public-demo",
        "repository_id": 101,
        "visibility": "public",
        "is_fork": True,
        "runtime_enabled": False,
        "integration_status": "discovered_not_enrolled",
        "allowed_operations": ["inspect", "dry_run"],
    }
    return {
        "inventory_complete": True,
        "inventory_count": 1,
        "repository_records": [record],
        "historical_records": [],
        "public_registry_privacy": {
            "private_repository_identifiers_stored": False,
        },
        "inventory_reconciliation": {
            "public_record_count": 1,
            "private_repository_count": 2,
            "live_search_result_count": 3,
            "visibility_counts": {"public": 1, "private": 2},
            "private_identity_details_stored": False,
        },
    }


def valid_engine_map():
    return {
        "schema_version": 1,
        "project_code": "DR-TRTT-OPS-001",
        "system": "DR-DK-SOVEREIGN-AI-OS",
        "policy": {
            "live_publish_and_production_deploy_require_founder_approval": True,
        },
        "interfaces": [
            {"id": "repository_descriptor", "version": "1.0", "purpose": "Repository identity"},
        ],
        "engines": [
            {
                "id": "control-plane",
                "repository": "TRTT-VOYAGE/public-demo",
                "role": "registry validation",
                "connection_mode": "native",
                "status": "metadata_only",
                "runtime_enabled": False,
                "allowed_operations": ["inspect", "dry_run"],
            },
            {
                "id": "private-vault",
                "repository": None,
                "role": "restricted private reference",
                "connection_mode": "restricted-reference",
                "status": "blocked_unverified",
                "repository_reference_status": "private_identity_redacted",
                "runtime_enabled": False,
                "allowed_operations": ["inspect", "dry_run"],
            },
        ],
        "relationships": [
            {
                "from": "control-plane",
                "to": "private-vault",
                "interface": "repository_descriptor",
                "mode": "audit-reference",
            },
        ],
        "not_connected_yet": [],
    }


class RegistryContractTests(unittest.TestCase):
    def test_accepts_public_records_and_aggregate_only_private_count(self):
        self.assertEqual(validate(valid_registry(), valid_engine_map()), [])

    def test_rejects_private_identity_inside_public_active_records(self):
        registry = valid_registry()
        registry["repository_records"][0]["visibility"] = "private"
        self.assertTrue(any("must not contain private" in item for item in validate(registry, valid_engine_map())))

    def test_rejects_inconsistent_public_private_totals(self):
        registry = valid_registry()
        registry["inventory_reconciliation"]["live_search_result_count"] = 99
        self.assertTrue(any("live search total" in item for item in validate(registry, valid_engine_map())))

    def test_rejects_runtime_enabled_repository(self):
        registry = valid_registry()
        registry["repository_records"][0]["runtime_enabled"] = True
        self.assertTrue(any("runtime must remain disabled" in item for item in validate(registry, valid_engine_map())))

    def test_rejects_duplicate_engine_ids(self):
        engine_map = valid_engine_map()
        engine_map["engines"].append(dict(engine_map["engines"][0]))
        self.assertTrue(any("unique IDs" in item for item in validate(valid_registry(), engine_map)))

    def test_rejects_unknown_relationship_endpoint(self):
        engine_map = valid_engine_map()
        engine_map["relationships"][0]["to"] = "unknown-engine"
        self.assertTrue(any("relationship endpoint unknown" in item for item in validate(valid_registry(), engine_map)))

    def test_rejects_unqualified_private_redaction(self):
        engine_map = valid_engine_map()
        engine_map["engines"][1]["repository_reference_status"] = "unverified"
        self.assertTrue(any("unknown or unverified repository" in item for item in validate(valid_registry(), engine_map)))


if __name__ == "__main__":
    unittest.main()
