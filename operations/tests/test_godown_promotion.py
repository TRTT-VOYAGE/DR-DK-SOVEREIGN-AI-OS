import copy
import unittest

from scripts.validate_godown_promotion import validate_manifest


class GodownPromotionGateTests(unittest.TestCase):
    def setUp(self):
        self.manifest = {
            "schema_version": "1.0.0",
            "source_snapshot": {
                "repository": "TRTT-VOYAGE/DK-IDEAS-GODOWN",
                "commit": "a" * 40,
                "registry_blob_sha": "b" * 40,
            },
            "policy": {
                "code_copying_enabled": False,
                "automatic_transfer_enabled": False,
                "owner_approval_required": True,
            },
            "summary": {"candidate_count": 1, "approved_count": 0, "transferred_count": 0},
            "candidates": [{
                "repository_id": "123",
                "repository": "TRTT-VOYAGE/example",
                "decision": "HOLD",
                "transfer_status": "NOT_TRANSFERRED",
                "reuse_decision": "NOT_APPROVED",
                "license_review": "NOT_TESTED",
                "provenance_review": "NOT_TESTED",
                "security_review": "NOT_TESTED",
                "owner_approval": False,
            }],
            "transfer_payloads": [],
        }

    def test_hold_state_is_valid(self):
        self.assertEqual(validate_manifest(self.manifest), [])

    def test_duplicate_repository_is_rejected(self):
        data = copy.deepcopy(self.manifest)
        data["candidates"].append(copy.deepcopy(data["candidates"][0]))
        data["summary"]["candidate_count"] = 2
        self.assertTrue(any("duplicate repository" in e for e in validate_manifest(data)))

    def test_transfer_without_gates_is_rejected(self):
        data = copy.deepcopy(self.manifest)
        item = data["candidates"][0]
        item["decision"] = "APPROVED FOR IMPLEMENTATION"
        item["transfer_status"] = "TRANSFERRED"
        data["summary"].update(approved_count=1, transferred_count=1)
        self.assertTrue(any("without reuse approval" in e for e in validate_manifest(data)))

    def test_fully_evidenced_transfer_passes_gate(self):
        data = copy.deepcopy(self.manifest)
        item = data["candidates"][0]
        item.update({
            "decision": "APPROVED FOR IMPLEMENTATION",
            "transfer_status": "TRANSFERRED",
            "reuse_decision": "APPROVED",
            "license_review": "PASS",
            "provenance_review": "PASS",
            "security_review": "PASS",
            "owner_approval": True,
            "transfer_commit": "c" * 40,
            "transfer_paths": ["docs/imported-example.md"],
        })
        data["summary"].update(approved_count=1, transferred_count=1)
        self.assertEqual(validate_manifest(data), [])


if __name__ == "__main__":
    unittest.main()
