import json
import unittest
from unittest.mock import Mock

from scripts.github_readonly_adapter import (
    AdapterError, fetch_repository_metadata, load_contract
)


def contract():
    return {
        "schema_version": 1,
        "project_code": "DR-TRTT-OPS-001",
        "repository": "TRTT-VOYAGE/example",
        "enrollment_status": "not_enrolled",
        "runtime_enabled": False,
        "allowed_operations": ["inspect_metadata", "dry_run"],
        "allowed_api_methods": ["GET"],
        "allowed_endpoints": ["/repos/TRTT-VOYAGE/example"],
        "safety": {
            "writes": False, "secrets": False, "publishing": False,
            "deployment": False, "deletion": False, "force_push": False
        }
    }


class FakeResponse:
    def __init__(self, payload):
        self.payload = payload

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read(self):
        return json.dumps(self.payload).encode("utf-8")


class ReadOnlyAdapterTests(unittest.TestCase):
    def test_fetches_only_allowlisted_metadata(self):
        opener = Mock(return_value=FakeResponse({
            "full_name": "TRTT-VOYAGE/example",
            "id": 123,
            "default_branch": "main",
            "visibility": "public",
            "archived": False
        }))
        result = fetch_repository_metadata(contract(), opener=opener)
        request = opener.call_args.args[0]
        self.assertEqual(request.get_method(), "GET")
        self.assertEqual(request.full_url, "https://api.github.com/repos/TRTT-VOYAGE/example")
        self.assertIsNone(request.get_header("Authorization"))
        self.assertEqual(result["decision"], "READ_ONLY_METADATA_FETCHED")
        self.assertFalse(result["target_write_performed"])
        self.assertFalse(result["secrets_accessed"])

    def test_rejects_runtime_enabled_contract(self):
        item = contract()
        item["runtime_enabled"] = True
        with self.assertRaises(AdapterError):
            fetch_repository_metadata(item, opener=Mock())

    def test_rejects_endpoint_outside_contract(self):
        item = contract()
        item["allowed_endpoints"] = ["/repos/TRTT-VOYAGE/other"]
        with self.assertRaises(AdapterError):
            fetch_repository_metadata(item, opener=Mock())

    def test_rejects_identity_mismatch(self):
        opener = Mock(return_value=FakeResponse({"full_name": "TRTT-VOYAGE/impostor"}))
        with self.assertRaises(AdapterError):
            fetch_repository_metadata(contract(), opener=opener)

    def test_rejects_unsafe_or_incomplete_contract(self):
        item = contract()
        item["safety"]["writes"] = True
        with self.assertRaises(AdapterError):
            load_contract_from_dict(item)

    def test_contract_loader_rejects_missing_safety_gate(self):
        item = contract()
        del item["safety"]["secrets"]
        with self.assertRaises(AdapterError):
            load_contract_from_dict(item)


def load_contract_from_dict(item):
    # Exercise the same validation path without filesystem dependencies.
    import tempfile
    from pathlib import Path
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory) / "contract.json"
        path.write_text(json.dumps(item), encoding="utf-8")
        return load_contract(path)


if __name__ == "__main__":
    unittest.main()
