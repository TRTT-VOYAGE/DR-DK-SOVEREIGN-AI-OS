import sqlite3
import tempfile
import unittest
from pathlib import Path

from engine.compute.contracts import (
    ComputeCapabilities, ComputePolicy, ComputeRequest, DataClass, WorkUnit, WorkerLane,
)
from engine.compute.orchestrator import ComputeOrchestrator
from engine.compute.router import decide_route
from engine.compute.scheduler import TaskScheduler
from engine.compute.telemetry import EvidenceLedger, EvidenceRecord, SQLiteEvidenceLedger
from engine.compute.contracts import WorkStatus


class ComputeRouterTests(unittest.TestCase):
    def setUp(self):
        self.capabilities = ComputeCapabilities(
            logical_cpu_cores=8,
            system_ram_bytes=16 * 1024**3,
            gpu_devices=({"vendor": "NVIDIA", "name": "Synthetic GPU", "vram_bytes": 8 * 1024**3},),
        )
        self.enabled_policy = ComputePolicy(
            runtime_enabled=True,
            local_provider_enabled=True,
            allowed_data_classes=(DataClass.PUBLIC, DataClass.INTERNAL),
            max_cost_usd=0.0,
            max_concurrency=2,
            allow_local_gpu=True,
        )

    def test_default_policy_blocks_runtime(self):
        decision = decide_route(ComputeRequest("req-1", DataClass.PUBLIC), self.capabilities)
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "RUNTIME_DISABLED")
        self.assertEqual(decision.route, "blocked")

    def test_provider_must_be_explicitly_active(self):
        decision = decide_route(
            ComputeRequest("req-2", DataClass.PUBLIC), self.capabilities,
            self.enabled_policy, provider_status="approved_disabled",
        )
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "LOCAL_PROVIDER_NOT_ACTIVE")

    def test_restricted_data_is_blocked(self):
        decision = decide_route(
            ComputeRequest("req-3", DataClass.RESTRICTED), self.capabilities,
            self.enabled_policy, provider_status="active",
        )
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "RESTRICTED_DATA_BLOCKED")

    def test_confidential_data_is_not_allowed_by_default_policy(self):
        decision = decide_route(
            ComputeRequest("req-4", DataClass.CONFIDENTIAL), self.capabilities,
            self.enabled_policy, provider_status="active",
        )
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "DATA_CLASS_NOT_ALLOWED")

    def test_gpu_required_blocks_when_gpu_not_detected(self):
        decision = decide_route(
            ComputeRequest("req-5", DataClass.PUBLIC, requires_gpu=True),
            ComputeCapabilities(logical_cpu_cores=4), self.enabled_policy,
            provider_status="active",
        )
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "LOCAL_GPU_UNAVAILABLE_OR_NOT_APPROVED")

    def test_gpu_hint_never_claims_actual_accelerator_usage(self):
        decision = decide_route(
            ComputeRequest("req-6", DataClass.PUBLIC, requires_gpu=True),
            self.capabilities, self.enabled_policy, provider_status="active",
        )
        self.assertTrue(decision.allowed)
        self.assertEqual(decision.accelerator_hint, "GPU_AVAILABLE_USAGE_NOT_VERIFIED")

    def test_cost_limit_is_enforced(self):
        decision = decide_route(
            ComputeRequest("req-7", DataClass.PUBLIC, estimated_cost_usd=0.01),
            self.capabilities, self.enabled_policy, provider_status="active",
        )
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "COST_LIMIT_EXCEEDED")


class TaskSchedulerTests(unittest.TestCase):
    def test_runs_dependencies_in_order(self):
        calls = []
        def first(payload):
            calls.append(("first", payload["value"]))
            return "ready"
        def second(payload):
            calls.append(("second", payload["value"]))
            return "done"

        units = (
            WorkUnit("work-a", WorkerLane.ARCHITECT, "first", payload={"value": 1}),
            WorkUnit("work-b", WorkerLane.BUILDER, "second", dependencies=("work-a",), payload={"value": 2}),
        )
        outcomes = TaskScheduler(max_concurrency=2).run(units, {"first": first, "second": second})
        self.assertEqual([item.status for item in outcomes], [WorkStatus.SUCCEEDED, WorkStatus.SUCCEEDED])
        self.assertEqual(calls, [("first", 1), ("second", 2)])

    def test_failed_dependency_blocks_downstream_task(self):
        calls = []
        def fail(_payload):
            raise RuntimeError("sensitive exception text must not be copied to evidence")
        def downstream(_payload):
            calls.append("downstream")

        units = (
            WorkUnit("work-a", WorkerLane.BUILDER, "fail"),
            WorkUnit("work-b", WorkerLane.TESTER, "downstream", dependencies=("work-a",)),
        )
        outcomes = TaskScheduler().run(units, {"fail": fail, "downstream": downstream})
        self.assertEqual(outcomes[0].status, WorkStatus.FAILED)
        self.assertEqual(outcomes[0].error_type, "RuntimeError")
        self.assertEqual(outcomes[1].status, WorkStatus.BLOCKED)
        self.assertEqual(calls, [])

    def test_cycle_is_rejected_before_handlers_run(self):
        calls = []
        units = (
            WorkUnit("work-a", WorkerLane.ARCHITECT, "handler", dependencies=("work-b",)),
            WorkUnit("work-b", WorkerLane.BUILDER, "handler", dependencies=("work-a",)),
        )
        with self.assertRaisesRegex(ValueError, "cycle"):
            TaskScheduler().run(units, {"handler": lambda _payload: calls.append(True)})
        self.assertEqual(calls, [])

    def test_unknown_handler_is_rejected(self):
        unit = WorkUnit("work-a", WorkerLane.AUDITOR, "not-registered")
        with self.assertRaisesRegex(ValueError, "unregistered handler"):
            TaskScheduler().run((unit,), {})

    def test_concurrency_is_bounded(self):
        with self.assertRaises(ValueError):
            TaskScheduler(max_concurrency=9)


class EvidenceAndOrchestratorTests(unittest.TestCase):
    def make_record(self, event_id="evt-1"):
        return EvidenceRecord(
            event_id=event_id, request_id="req-1", policy_version="1.0",
            route="blocked", status="BLOCKED", reason_code="RUNTIME_DISABLED",
            timestamp_utc="2026-12-17T00:00:00Z",
        )

    def test_evidence_export_contains_only_redacted_metadata(self):
        ledger = EvidenceLedger()
        ledger.append(self.make_record())
        exported = ledger.export()
        self.assertEqual(len(exported), 1)
        self.assertNotIn("prompt", exported[0])
        self.assertNotIn("completion", exported[0])
        self.assertNotIn("secret", exported[0])
        self.assertEqual(len(ledger.records), 1)

    def test_sqlite_evidence_survives_reopen(self):
        with tempfile.TemporaryDirectory() as directory:
            database = Path(directory) / "evidence.sqlite3"
            with SQLiteEvidenceLedger(database) as ledger:
                ledger.append(self.make_record())
            with SQLiteEvidenceLedger(database) as reopened:
                self.assertEqual(reopened.records, (self.make_record(),))
                self.assertNotIn("prompt", reopened.export()[0])
                self.assertNotIn("completion", reopened.export()[0])

    def test_sqlite_evidence_rejects_update_and_delete(self):
        with tempfile.TemporaryDirectory() as directory:
            database = Path(directory) / "evidence.sqlite3"
            with SQLiteEvidenceLedger(database) as ledger:
                ledger.append(self.make_record())
                with self.assertRaisesRegex(sqlite3.IntegrityError, "append-only"):
                    ledger._connection.execute(
                        "UPDATE compute_evidence SET status='CHANGED' WHERE event_id='evt-1'"
                    )
                with self.assertRaisesRegex(sqlite3.IntegrityError, "append-only"):
                    ledger._connection.execute(
                        "DELETE FROM compute_evidence WHERE event_id='evt-1'"
                    )
                self.assertEqual(len(ledger.records), 1)

    def test_sqlite_evidence_rejects_duplicate_event_ids(self):
        with tempfile.TemporaryDirectory() as directory:
            with SQLiteEvidenceLedger(Path(directory) / "evidence.sqlite3") as ledger:
                ledger.append(self.make_record())
                with self.assertRaises(sqlite3.IntegrityError):
                    ledger.append(self.make_record())

    def test_sqlite_evidence_requires_a_durable_path(self):
        with self.assertRaisesRegex(ValueError, "filesystem"):
            SQLiteEvidenceLedger(":memory:")

    def test_orchestrator_keeps_runtime_disabled_by_default(self):
        orchestrator = ComputeOrchestrator(ComputeCapabilities(logical_cpu_cores=4))
        decision = orchestrator.preflight(ComputeRequest("req-2", DataClass.PUBLIC))
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "RUNTIME_DISABLED")

    def test_orchestrator_can_run_only_registered_local_handlers(self):
        orchestrator = ComputeOrchestrator(
            ComputeCapabilities(logical_cpu_cores=4), ComputePolicy(max_concurrency=2),
        )
        units = (WorkUnit("work-1", WorkerLane.EVIDENCE, "safe-handler"),)
        outcomes = orchestrator.run_work_units(units, {"safe-handler": lambda _payload: "recorded"})
        self.assertEqual(outcomes[0].status, WorkStatus.SUCCEEDED)
        self.assertEqual(outcomes[0].result, "recorded")


if __name__ == "__main__":
    unittest.main()
