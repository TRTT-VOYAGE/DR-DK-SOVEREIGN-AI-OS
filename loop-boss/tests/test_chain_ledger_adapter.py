import copy
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CYCLE = ROOT / "continuous-work-cycle"
CHAIN_PATH = CYCLE / "examples" / "pr-chain.example.json"
ADAPTER_PATH = CYCLE / "validation" / "chain_ledger_adapter.py"
spec = importlib.util.spec_from_file_location("chain_ledger_adapter", ADAPTER_PATH)
adapter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(adapter)


class ChainLedgerAdapterTests(unittest.TestCase):
    def setUp(self):
        self.chain = json.loads(CHAIN_PATH.read_text(encoding="utf-8"))
        self.idempotency_key = "synthetic-idem-001"

    def test_started_stages_are_appended_and_not_started_are_skipped(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            result = adapter.sync_chain_to_ledger(
                path, self.chain, idempotency_key=self.idempotency_key
            )
            self.assertEqual("SYNCED", result["decision"])
            self.assertEqual(4, result["ledger_event_count"])
            self.assertEqual(["stair-02", "spider-web", "quality-merge-gate",
                              "merge", "default-branch-readback", "loop-handoff"],
                             result["skipped_stage_ids"])
            events = adapter._ledger.read_ledger(path)
            self.assertEqual(["first-step-gate", "bridge-01", "bridge-02", "stair-01"],
                             [event["stage_id"] for event in events])
            self.assertEqual("IN_PROGRESS", events[-1]["status"])

    def test_not_verified_status_is_normalized_for_ledger_schema(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            chain = copy.deepcopy(self.chain)
            chain["stages"][3]["status"] = "NOT_VERIFIED"
            adapter.sync_chain_to_ledger(path, chain,
                                         idempotency_key=self.idempotency_key)
            events = adapter._ledger.read_ledger(path)
            self.assertEqual("NOT VERIFIED", events[-1]["status"])

    def test_exact_replay_is_a_noop_without_duplicate_events(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            first = adapter.sync_chain_to_ledger(path, self.chain,
                                                 idempotency_key=self.idempotency_key)
            second = adapter.sync_chain_to_ledger(path, self.chain,
                                                  idempotency_key=self.idempotency_key)
            self.assertEqual(4, first["ledger_event_count"])
            self.assertEqual("NO_CHANGES", second["decision"])
            self.assertEqual(4, second["ledger_event_count"])
            self.assertEqual(4, len(second["replayed_event_ids"]))

    def test_invalid_chain_is_rejected_before_any_write(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            invalid = copy.deepcopy(self.chain)
            invalid["stages"][0]["evidence_refs"] = []
            with self.assertRaisesRegex(ValueError, "PR chain validation failed"):
                adapter.sync_chain_to_ledger(path, invalid,
                                             idempotency_key=self.idempotency_key)
            self.assertFalse(path.exists())

    def test_downstream_started_after_failed_stage_is_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            invalid = copy.deepcopy(self.chain)
            invalid["stages"][3]["status"] = "FAIL"
            invalid["stages"][4]["status"] = "IN_PROGRESS"
            with self.assertRaisesRegex(ValueError, "downstream stage cannot start"):
                adapter.sync_chain_to_ledger(path, invalid,
                                             idempotency_key=self.idempotency_key)
            self.assertFalse(path.exists())

    def test_changed_head_requires_restart_and_recovery_reports_it(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            adapter.sync_chain_to_ledger(path, self.chain,
                                         idempotency_key=self.idempotency_key)
            changed = copy.deepcopy(self.chain)
            changed["head_sha"] = "f" * 40
            with self.assertRaisesRegex(ValueError, "head SHA changed; restart required"):
                adapter.sync_chain_to_ledger(path, changed,
                                             idempotency_key=self.idempotency_key)
            decision = adapter.recover_chain(
                path, self.chain, idempotency_key=self.idempotency_key,
                head_sha="f" * 40,
            )
            self.assertEqual("RESTART_REQUIRED", decision["decision"])

    def test_corrupt_ledger_fails_closed(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.jsonl"
            adapter.sync_chain_to_ledger(path, self.chain,
                                         idempotency_key=self.idempotency_key)
            rows = path.read_text(encoding="utf-8").splitlines()
            event = json.loads(rows[0])
            event["status"] = "FAIL"
            rows[0] = json.dumps(event)
            path.write_text("\n".join(rows) + "\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "ledger validation failed"):
                adapter.sync_chain_to_ledger(path, self.chain,
                                             idempotency_key=self.idempotency_key)


if __name__ == "__main__":
    unittest.main()
