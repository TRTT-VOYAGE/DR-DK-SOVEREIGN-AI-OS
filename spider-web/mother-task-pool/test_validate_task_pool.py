"""Regression tests for the permanent Mother Task Pool validator."""

import json
import tempfile
import unittest
from pathlib import Path

from validate_task_pool import EVENTS_PATH, POOL_PATH, validate


class MotherTaskPoolValidatorTests(unittest.TestCase):
    def setUp(self):
        self.pool = json.loads(POOL_PATH.read_text(encoding="utf-8"))
        self.events = EVENTS_PATH.read_text(encoding="utf-8")

    def run_with(self, pool, events=None):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            pool_path = root / "task-pool.json"
            events_path = root / "events.jsonl"
            pool_path.write_text(json.dumps(pool), encoding="utf-8")
            events_path.write_text(self.events if events is None else events, encoding="utf-8")
            return validate(pool_path, events_path)

    def test_current_registry_and_event_chain_pass(self):
        self.assertEqual(validate(), [])

    def test_duplicate_task_id_is_rejected(self):
        pool = json.loads(json.dumps(self.pool))
        pool["tasks"].append(json.loads(json.dumps(pool["tasks"][0])))
        self.assertTrue(any("duplicate task_id" in item for item in self.run_with(pool)))

    def test_missing_dependency_is_rejected(self):
        pool = json.loads(json.dumps(self.pool))
        pool["tasks"][1]["depends_on"] = ["DKLP-9999"]
        self.assertTrue(any("missing dependency" in item for item in self.run_with(pool)))

    def test_dependency_cycle_is_rejected(self):
        pool = json.loads(json.dumps(self.pool))
        pool["tasks"][0]["depends_on"] = ["DKLP-0002"]
        self.assertTrue(any("dependency cycle" in item for item in self.run_with(pool)))

    def test_mother_merge_policy_cannot_be_disabled(self):
        pool = json.loads(json.dumps(self.pool))
        pool["mother_pr_policy"]["never_merge"] = False
        self.assertTrue(any("never_merge=true" in item for item in self.run_with(pool)))

    def test_overlay_rejects_changed_source_payload(self):
        lines = self.events.splitlines()
        event = json.loads(lines[96])
        event["status"] = "ALTERED"
        lines[96] = json.dumps(event, separators=(",", ":"))
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            pool_path = root / "task-pool.json"
            events_path = root / "events.jsonl"
            pool_path.write_text(json.dumps(self.pool), encoding="utf-8")
            events_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
            self.assertTrue(any("immutable source payload differs" in item for item in validate(pool_path, events_path)))

    def test_tampered_event_is_rejected(self):
        event = json.loads(self.events.splitlines()[0])
        event["status"] = "DONE"
        tampered = json.dumps(event) + "\n" + self.events.splitlines()[1] + "\n"
        self.assertTrue(any("event hash mismatch" in item for item in self.run_with(self.pool, tampered)))

    def test_privacy_redaction_tombstone_rejects_restored_private_values(self):
        lines = self.events.splitlines()
        event = json.loads(lines[26])
        event["private_repositories"][0] = "UNREDACTED_VALUE"
        lines[26] = json.dumps(event, separators=(",", ":"))
        errors = self.run_with(self.pool, "\\n".join(lines) + "\\n")
        self.assertTrue(any("privacy redaction payload mismatch" in item for item in errors))


if __name__ == "__main__":
    unittest.main()
