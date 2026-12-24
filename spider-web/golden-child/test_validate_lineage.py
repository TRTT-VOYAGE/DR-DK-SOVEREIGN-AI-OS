"""Regression tests for the Golden Child Mother-task lineage validator."""

import copy
import json
import unittest

from validate_lineage import HISTORICAL_PATH, CURRENT_PATH, GATE_PATH, RECONCILIATION_GATE_PATH, validate, validate_manifest, validate_gate, validate_reconciliation_gate


class GoldenChildLineageTests(unittest.TestCase):
    def setUp(self):
        self.current = json.loads(CURRENT_PATH.read_text(encoding="utf-8"))
        self.historical = json.loads(HISTORICAL_PATH.read_text(encoding="utf-8"))
        self.gate = json.loads(GATE_PATH.read_text(encoding="utf-8"))
        self.reconciliation_gate = json.loads(RECONCILIATION_GATE_PATH.read_text(encoding="utf-8"))

    def test_current_and_historical_records_pass(self):
        self.assertEqual(validate(), [])

    def test_current_record_requires_mother_pr(self):
        record = copy.deepcopy(self.current)
        record["task_lineage"]["mother_task_pool_pr_url"] = None
        self.assertTrue(any("Mother Task Pool PR #682" in item for item in validate_manifest(record)))

    def test_current_record_requires_one_registered_task_id(self):
        record = copy.deepcopy(self.current)
        record["task_lineage"]["task_id"] = "DKLP-9999"
        self.assertTrue(any("exactly task DKLP-0002" in item for item in validate_manifest(record)))

    def test_child_must_branch_from_default(self):
        record = copy.deepcopy(self.current)
        record["pull_request"]["base"] = "feat/mother-branch"
        self.assertTrue(any("target default branch" in item for item in validate_manifest(record)))

    def test_parent_task_and_generation_are_fixed(self):
        record = copy.deepcopy(self.current)
        record["task_lineage"]["parent_task_id"] = "DKLP-0009"
        record["task_lineage"]["generation"] = 2
        errors = validate_manifest(record)
        self.assertTrue(any("parent task DKLP-0001" in item for item in errors))
        self.assertTrue(any("generation 1" in item for item in errors))

    def test_task_lineage_is_not_a_technical_edge(self):
        record = copy.deepcopy(self.current)
        record["scope"]["dependency_edges"] = [{
            "from": "mother", "to": "child", "type": "technical_dependency",
            "status": "PASS", "evidence": ["PR link"]
        }]
        self.assertTrue(any("not be misrepresented" in item for item in validate_manifest(record)))

    def test_historical_baseline_is_not_relabelled_as_current(self):
        record = copy.deepcopy(self.historical)
        record["task_lineage"]["record_kind"] = "CURRENT"
        self.assertTrue(any("record_kind must be HISTORICAL" in item for item in validate_manifest(record, historical=True)))

    def test_first_step_gate_has_all_ten_pass_checks(self):
        self.assertEqual(validate_gate(self.gate), [])

    def test_first_step_gate_fails_closed_when_a_check_is_not_pass(self):
        gate = copy.deepcopy(self.gate)
        gate["checks"][3]["status"] = "NOT VERIFIED"
        self.assertTrue(any("is not PASS" in item for item in validate_gate(gate)))

    def test_first_step_gate_never_grants_merge_authority(self):
        gate = copy.deepcopy(self.gate)
        gate["authority"]["merge_authority_granted"] = True
        self.assertTrue(any("must not grant merge authority" in item for item in validate_gate(gate)))

    def test_merged_current_manifest_has_exact_merge_evidence(self):
        record = copy.deepcopy(self.current)
        self.assertEqual(validate_manifest(record), [])

    def test_merged_current_manifest_rejects_missing_merge_sha(self):
        record = copy.deepcopy(self.current)
        record["pull_request"]["merge_commit_sha"] = None
        self.assertTrue(any("merge_commit_sha" in item for item in validate_manifest(record)))

    def test_merged_current_manifest_rejects_wrong_source_head(self):
        record = copy.deepcopy(self.current)
        record["pull_request"]["head_sha"] = "0" * 40
        self.assertTrue(any("source head SHA" in item for item in validate_manifest(record)))

    def test_merged_manifest_requires_timestamp(self):
        record = copy.deepcopy(self.historical)
        record["pull_request"]["merged_at"] = None
        self.assertTrue(any("merged_at" in item for item in validate_manifest(record, historical=True)))

    def test_reconciliation_gate_has_all_ten_pass_checks(self):
        self.assertEqual(validate_reconciliation_gate(self.reconciliation_gate), [])

    def test_reconciliation_gate_never_grants_merge_authority(self):
        gate = copy.deepcopy(self.reconciliation_gate)
        gate["authority"]["merge_authority_granted"] = True
        self.assertTrue(any("must not grant merge_authority_granted" in item for item in validate_reconciliation_gate(gate)))

    def test_runtime_and_deployment_remain_unclaimed(self):
        record = copy.deepcopy(self.current)
        record["evidence"]["runtime"] = "PASS"
        self.assertTrue(any("runtime must remain NOT TESTED" in item for item in validate_manifest(record)))


if __name__ == "__main__":
    unittest.main()
