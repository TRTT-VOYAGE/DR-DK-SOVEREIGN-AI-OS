import copy
import importlib.util
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RESILIENCE = ROOT / "resilience"
SPEC = importlib.util.spec_from_file_location("recovery_exercise", RESILIENCE / "validate_recovery_exercise.py")
MOD = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MOD)
RECORD = json.loads((RESILIENCE / "recovery-exercise.example.json").read_text(encoding="utf-8"))
PLAYBOOK = json.loads((RESILIENCE / "recovery-playbook.json").read_text(encoding="utf-8"))


def passing_record():
    record = copy.deepcopy(RECORD)
    record["exercise_status"] = "PASS"
    record["observed_route"] = list(record["expected_route"])
    record["checkpoint"] = {
        "task_id": "DKLP-0118",
        "repository": "TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE",
        "branch": "main",
        "head_sha": "9481512f08ba652497e76c878c57f737ce425a38",
        "evidence_ref": "https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/commit/9481512f08ba652497e76c878c57f737ce425a38",
        "verified_at": "2026-12-24T20:24:18Z"
    }
    record["evidence_refs"] = ["https://example.invalid/manual-exercise-evidence"]
    record["owner_gate"] = {
        "status": "APPROVED",
        "evidence_ref": "https://example.invalid/owner-gate-evidence"
    }
    record["hold_reason"] = None
    return record


class RecoveryExerciseEvidenceTests(unittest.TestCase):
    def test_unrun_example_is_valid_without_claiming_execution(self):
        self.assertEqual(MOD.validate(RECORD, PLAYBOOK), [])

    def test_pass_requires_full_evidence_and_owner_gate(self):
        self.assertEqual(MOD.validate(passing_record(), PLAYBOOK), [])

    def test_pass_without_checkpoint_is_rejected(self):
        record = passing_record()
        record["checkpoint"]["head_sha"] = None
        self.assertTrue(any("complete task/repository/branch/head/evidence checkpoint" in e for e in MOD.validate(record, PLAYBOOK)))

    def test_pass_without_evidence_is_rejected(self):
        record = passing_record()
        record["evidence_refs"] = []
        self.assertTrue(any("PASS requires evidence_refs" in e for e in MOD.validate(record, PLAYBOOK)))

    def test_pass_without_owner_approval_is_rejected(self):
        record = passing_record()
        record["owner_gate"] = {"status": "PENDING", "evidence_ref": None}
        self.assertTrue(any("evidenced Owner gate" in e for e in MOD.validate(record, PLAYBOOK)))

    def test_pass_with_wrong_route_is_rejected(self):
        record = passing_record()
        record["observed_route"] = ["BRIDGE", "STAIR"]
        self.assertTrue(any("observed route to match" in e for e in MOD.validate(record, PLAYBOOK)))

    def test_unknown_scenario_is_rejected(self):
        record = copy.deepcopy(RECORD)
        record["scenario_id"] = "EDGE:UNKNOWN"
        self.assertTrue(any("scenario_id must exist" in e for e in MOD.validate(record, PLAYBOOK)))

    def test_checkpoint_repository_mismatch_is_rejected(self):
        record = passing_record()
        record["checkpoint"]["repository"] = "TRTT-VOYAGE/OTHER"
        self.assertTrue(any("checkpoint repository identity mismatch" in e for e in MOD.validate(record, PLAYBOOK)))

    def test_automatic_failover_is_rejected(self):
        record = copy.deepcopy(RECORD)
        record["safety"]["automatic_failover"] = True
        self.assertTrue(any("automatic_failover must remain false" in e for e in MOD.validate(record, PLAYBOOK)))

    def test_automatic_resume_is_rejected(self):
        record = copy.deepcopy(RECORD)
        record["safety"]["automatic_resume"] = True
        self.assertTrue(any("automatic_resume must remain false" in e for e in MOD.validate(record, PLAYBOOK)))

    def test_runtime_claim_is_rejected(self):
        record = copy.deepcopy(RECORD)
        record["safety"]["runtime"] = "LIVE"
        self.assertTrue(any("runtime must remain NOT_IMPLEMENTED" in e for e in MOD.validate(record, PLAYBOOK)))

    def test_not_run_cannot_contain_evidence(self):
        record = copy.deepcopy(RECORD)
        record["evidence_refs"] = ["https://example.invalid/evidence"]
        self.assertTrue(any("NOT_RUN records cannot claim" in e for e in MOD.validate(record, PLAYBOOK)))

    def test_resume_is_never_authorized_by_exercise_record(self):
        record = passing_record()
        record["resume_authorized"] = True
        self.assertTrue(any("must never authorize recovery resume" in e for e in MOD.validate(record, PLAYBOOK)))


if __name__ == "__main__":
    unittest.main()
