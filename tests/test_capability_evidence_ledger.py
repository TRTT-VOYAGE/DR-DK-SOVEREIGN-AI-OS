import copy
import unittest

from scripts.capability_evidence_ledger import build_ledger, validate_ledger


class CapabilityEvidenceLedgerTests(unittest.TestCase):
    def setUp(self):
        self.engine_map = {"engines": [
            {"id": "control-plane", "repository": "TRTT-VOYAGE/os",
             "role": "policy and orchestration", "status": "metadata_only",
             "runtime_enabled": False, "allowed_operations": ["inspect", "dry_run"]}]}
        self.godown = {"resources": [
            {"sequence": 1, "repository": "TRTT-VOYAGE/tool",
             "capability_summary": "Tool integration candidate",
             "implementation_status": "CAPABILITY_REGISTERED_ROUTING_ONLY",
             "runtime_enabled": False, "execution_allowed": False,
             "decision": "HOLD", "rights_gate": "UNKNOWN"}]}
        self.triggers = {"triggers": [
            {"id": 37, "key": "provenance", "title": "Provenance Tracker",
             "status": "implemented", "execution_mode": "deterministic_ci",
             "owner_approval_required": True, "acceptance": ["test contract"]},
            {"id": 40, "key": "capability-evidence-ledger", "title": "Capability Evidence Ledger",
             "status": "planned", "execution_mode": "not_implemented",
             "owner_approval_required": True, "acceptance": ["test contract"]}]}

    def test_builds_all_three_registry_families_without_claiming_verification(self):
        ledger = build_ledger(self.engine_map, self.godown, self.triggers)
        self.assertEqual(ledger["counts"]["total_records"], 4)
        self.assertEqual(ledger["counts"]["engine_records"], 1)
        self.assertEqual(ledger["counts"]["godown_resource_records"], 1)
        self.assertEqual(ledger["counts"]["trigger_records"], 2)
        self.assertEqual(ledger["counts"]["independently_verified"], 0)
        self.assertEqual(ledger["counts"]["not_independently_verified"], 4)
        self.assertEqual(validate_ledger(ledger), [])

    def test_registry_only_records_cannot_be_marked_verified(self):
        ledger = build_ledger(self.engine_map, self.godown, self.triggers)
        ledger["records"][0]["evidence_status"] = "INDEPENDENTLY_VERIFIED"
        self.assertTrue(any("cannot be marked verified" in error for error in validate_ledger(ledger)))

    def test_execution_cannot_be_enabled_by_registry_presence(self):
        ledger = build_ledger(self.engine_map, self.godown, self.triggers)
        ledger["records"][0]["execution_allowed"] = True
        self.assertTrue(any("execution must remain disabled" in error for error in validate_ledger(ledger)))

    def test_runtime_flags_must_be_boolean(self):
        engines = copy.deepcopy(self.engine_map)
        engines["engines"][0]["runtime_enabled"] = "yes"
        with self.assertRaises(ValueError):
            build_ledger(engines, self.godown, self.triggers)

    def test_planning_resource_cannot_be_execution_enabled(self):
        resources = copy.deepcopy(self.godown)
        resources["resources"][0]["execution_allowed"] = True
        with self.assertRaises(ValueError):
            build_ledger(self.engine_map, resources, self.triggers)

    def test_duplicate_capability_ids_are_rejected(self):
        triggers = copy.deepcopy(self.triggers)
        triggers["triggers"].append(copy.deepcopy(triggers["triggers"][0]))
        ledger = build_ledger(self.engine_map, self.godown, triggers)
        self.assertTrue(any("must be unique" in error for error in validate_ledger(ledger)))

    def test_source_documents_are_not_mutated(self):
        engine_map, godown, triggers = map(copy.deepcopy, (self.engine_map, self.godown, self.triggers))
        build_ledger(engine_map, godown, triggers)
        self.assertEqual(engine_map, self.engine_map)
        self.assertEqual(godown, self.godown)
        self.assertEqual(triggers, self.triggers)

    def test_missing_source_array_fails_closed(self):
        with self.assertRaises(ValueError):
            build_ledger({"engines": []}, {}, self.triggers)


if __name__ == "__main__":
    unittest.main()
