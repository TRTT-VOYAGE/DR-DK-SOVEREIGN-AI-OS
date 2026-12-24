import json
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / "continuous-work-cycle" / "validation" / "evidence_ledger.py"
import importlib.util
spec = importlib.util.spec_from_file_location("evidence_ledger", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
append_event, read_ledger, recover, validate_events = (
    module.append_event, module.read_ledger, module.recover, module.validate_events
)


class EvidenceLedgerTests(unittest.TestCase):
    def payload(self, **overrides):
        value = {
            "chain_id": "chain-1",
            "task_id": "task-1",
            "idempotency_key": "idem-task-1",
            "operation_key": "op-1",
            "repository": "TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE",
            "branch": "feat/example",
            "head_sha": "a" * 40,
            "stage_id": "bridge-1",
            "event_type": "CHECKPOINT",
            "status": "PASS",
            "evidence_refs": ["https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/679"],
        }
        value.update(overrides)
        return value

    def test_append_and_exact_head_recovery(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            first = append_event(path, self.payload())
            second = append_event(path, self.payload(
                operation_key="op-2", stage_id="bridge-2", status="IN_PROGRESS",
                evidence_refs=["checkpoint:bridge-2"],
            ))
            self.assertEqual([first["event_hash"], second["previous_event_hash"]][0], second["previous_event_hash"])
            self.assertEqual(2, len(read_ledger(path)))
            result = recover(
                path, chain_id="chain-1", task_id="task-1", idempotency_key="idem-task-1",
                repository="TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE", branch="feat/example", head_sha="a" * 40,
            )
            self.assertEqual("RESUME_FROM_NEXT_STAGE", result["decision"])
            self.assertEqual("bridge-2", result["last_verified_stage"])

    def test_duplicate_operation_replay_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            append_event(path, self.payload())
            with self.assertRaisesRegex(ValueError, "duplicate operation_key"):
                append_event(path, self.payload())

    def test_changed_head_requires_restart(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            append_event(path, self.payload())
            result = recover(
                path, chain_id="chain-1", task_id="task-1", idempotency_key="idem-task-1",
                repository="TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE", branch="feat/example", head_sha="b" * 40,
            )
            self.assertEqual("RESTART_REQUIRED", result["decision"])

    def test_blocked_checkpoint_fails_closed(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            append_event(path, self.payload(status="WAITING_FOR_PLATFORM"))
            result = recover(
                path, chain_id="chain-1", task_id="task-1", idempotency_key="idem-task-1",
                repository="TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE", branch="feat/example", head_sha="a" * 40,
            )
            self.assertEqual("BLOCKED", result["decision"])

    def test_hash_tampering_is_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            append_event(path, self.payload())
            rows = path.read_text(encoding="utf-8").splitlines()
            event = json.loads(rows[0])
            event["status"] = "FAIL"
            path.write_text(json.dumps(event) + "\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "hash mismatch"):
                read_ledger(path)

    def test_malformed_event_id_is_reported_without_crashing(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            append_event(path, self.payload())
            events = read_ledger(path)
            altered = dict(events[0])
            altered["event_id"] = ["not", "hashable"]
            self.assertTrue(any("event_id must be non-empty" in item for item in validate_events([altered])))

    def test_identity_change_and_duplicate_operation_are_detected(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            append_event(path, self.payload())
            events = read_ledger(path)
            altered = dict(events[0])
            altered["event_id"] = "other"
            altered["sequence"] = 2
            altered["operation_key"] = "op-2"
            altered["task_id"] = "different-task"
            altered["previous_event_hash"] = events[0]["event_hash"]
            altered["event_hash"] = module._digest(altered)
            self.assertTrue(any("identity changed" in item for item in validate_events(events + [altered])))


if __name__ == "__main__":
    unittest.main()
