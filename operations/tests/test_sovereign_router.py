import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock

from scripts.sovereign_router import RouterError, route

REGISTRY = json.loads(Path("governance/registry/repositories.json").read_text(encoding="utf-8"))
KNOWN = "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-"


def valid_contract(repository=KNOWN):
    return {
        "schema_version": 1,
        "project_code": "DR-TRTT-OPS-001",
        "repository": repository,
        "contract_status": "provisional_read_only",
        "enrollment_status": "not_enrolled",
        "runtime_enabled": False,
        "allowed_operations": ["inspect_metadata", "dry_run"],
        "allowed_api_methods": ["GET"],
        "allowed_endpoints": ["/repos/" + repository],
        "safety": {
            "writes": False, "secrets": False, "publishing": False,
            "deployment": False, "deletion": False, "force_push": False
        }
    }


class ContractAwareRouterTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.contracts = Path(self.temp.name) / "contracts"
        self.contracts.mkdir()
        (self.contracts / "command-center.json").write_text(
            json.dumps(valid_contract()), encoding="utf-8"
        )

    def tearDown(self):
        self.temp.cleanup()

    def test_dry_run_remains_policy_only_and_does_not_call_adapter(self):
        adapter = Mock()
        result = route(REGISTRY, KNOWN, "dry_run", self.contracts, adapter)
        self.assertEqual(result["decision"], "DRY_RUN_ONLY")
        self.assertFalse(result["target_access_performed"])
        adapter.assert_not_called()

    def test_inspect_uses_matching_contract_and_returns_metadata(self):
        metadata = {
            "repository": KNOWN,
            "repository_id": 1471727658,
            "default_branch": "main",
            "visibility": "public",
            "decision": "READ_ONLY_METADATA_FETCHED"
        }
        adapter = Mock(return_value=metadata)
        result = route(REGISTRY, KNOWN, "inspect", self.contracts, adapter)
        adapter.assert_called_once()
        self.assertEqual(result["decision"], "READ_ONLY_METADATA_FETCHED")
        self.assertTrue(result["target_access_performed"])
        self.assertFalse(result["repository_write_performed"])
        self.assertFalse(result["secrets_accessed"])
        self.assertEqual(result["metadata"], metadata)
        self.assertEqual(result["enrollment_status"], "not_enrolled")

    def test_inspect_rejects_missing_contract(self):
        with self.assertRaises(RouterError):
            route(REGISTRY, "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS", "inspect", self.contracts, Mock())

    def test_inspect_rejects_duplicate_contracts(self):
        (self.contracts / "duplicate.json").write_text(
            json.dumps(valid_contract()), encoding="utf-8"
        )
        with self.assertRaises(RouterError):
            route(REGISTRY, KNOWN, "inspect", self.contracts, Mock())

    def test_inspect_ignores_non_capability_integration_dossier(self):
        dossier = {
            "contract_id": "DRDK-FPI-004",
            "repository": KNOWN,
            "integration_mode": "metadata_adapter_candidate",
            "runtime_enabled": False,
            "allowed_operations": ["registry_reference"]
        }
        (self.contracts / "first-party-dossier.json").write_text(
            json.dumps(dossier), encoding="utf-8"
        )
        adapter = Mock(return_value={
            "repository": KNOWN,
            "repository_id": 1471727658,
            "default_branch": "main",
            "visibility": "public"
        })
        result = route(REGISTRY, KNOWN, "inspect", self.contracts, adapter)
        self.assertEqual(result["decision"], "READ_ONLY_METADATA_FETCHED")
        adapter.assert_called_once()

    def test_inspect_rejects_contract_without_metadata_capability(self):
        item = valid_contract()
        item["allowed_operations"] = ["dry_run"]
        (self.contracts / "command-center.json").write_text(json.dumps(item), encoding="utf-8")
        with self.assertRaises(RouterError):
            route(REGISTRY, KNOWN, "inspect", self.contracts, Mock())

    def test_inspect_rejects_enabled_runtime(self):
        item = valid_contract()
        item["runtime_enabled"] = True
        (self.contracts / "command-center.json").write_text(json.dumps(item), encoding="utf-8")
        with self.assertRaises(RouterError):
            route(REGISTRY, KNOWN, "inspect", self.contracts, Mock())

    def test_inspect_rejects_metadata_identity_mismatch(self):
        adapter = Mock(return_value={"repository": "TRTT-VOYAGE/impostor"})
        with self.assertRaises(RouterError):
            route(REGISTRY, KNOWN, "inspect", self.contracts, adapter)

    def test_unknown_repository_is_rejected(self):
        with self.assertRaises(RouterError):
            route(REGISTRY, "TRTT-VOYAGE/not-in-registry", "dry_run", self.contracts)

    def test_unsupported_task_is_rejected(self):
        with self.assertRaises(RouterError):
            route(REGISTRY, KNOWN, "deploy", self.contracts)

    def test_missing_safety_gate_is_rejected(self):
        altered = dict(REGISTRY)
        altered["global_safety"] = dict(REGISTRY["global_safety"])
        altered["global_safety"]["force_push_enabled"] = None
        with self.assertRaises(RouterError):
            route(altered, KNOWN, "dry_run", self.contracts)

    def test_disallowed_registry_operation_is_rejected(self):
        altered = json.loads(json.dumps(REGISTRY))
        next(item for item in altered["repository_records"] if item["repository"] == KNOWN)["allowed_operations"] = ["dry_run"]
        with self.assertRaises(RouterError):
            route(altered, KNOWN, "inspect", self.contracts, Mock())


if __name__ == "__main__":
    unittest.main()
