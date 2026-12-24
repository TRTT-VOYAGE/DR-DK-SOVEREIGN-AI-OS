import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts.collect_public_pr_snapshot import CollectorError
from scripts.run_public_pr_inventory_audit import main, run_inventory_audit


def snapshot():
    return {
        "schema_version": "1.0.0",
        "snapshot_at": "2026-12-24T12:00:00Z",
        "stale_after_days": 30,
        "repositories": [
            {
                "full_name": "TRTT-VOYAGE/sample",
                "pull_requests": [
                    {
                        "number": 7,
                        "title": "Add audit integration",
                        "state": "open",
                        "updated_at": "2026-12-23T12:00:00Z",
                        "url": "https://github.com/TRTT-VOYAGE/sample/pull/7",
                        "mergeable": None,
                        "checks_state": "unknown",
                        "review_state": "unknown",
                    }
                ],
            }
        ],
    }


class PublicPRInventoryAuditIntegrationTests(unittest.TestCase):
    @patch("scripts.run_public_pr_inventory_audit.collect_snapshot")
    def test_runs_collector_output_through_offline_auditor(self, collect):
        collect.return_value = snapshot()
        report = run_inventory_audit(["TRTT-VOYAGE/sample"], 14)

        collect.assert_called_once_with(["TRTT-VOYAGE/sample"], 14)
        self.assertEqual(report["decision"], "AUDIT_COMPLETE")
        self.assertEqual(report["summary"]["pull_requests"], 1)
        self.assertIn("MERGEABILITY_NOT_VERIFIED", report["results"][0]["flags"])
        self.assertFalse(report["source"]["authenticated"])
        self.assertFalse(report["source"]["automatic_close_or_merge"])

    @patch("scripts.run_public_pr_inventory_audit.collect_snapshot")
    def test_cli_writes_the_audit_report_not_the_raw_snapshot(self, collect):
        collect.return_value = snapshot()
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "audit-report.json"
            exit_code = main(["--repo", "TRTT-VOYAGE/sample", "--output", str(output)])

            self.assertEqual(exit_code, 0)
            report = json.loads(output.read_text(encoding="utf-8"))
            self.assertEqual(report["decision"], "AUDIT_COMPLETE")
            self.assertEqual(report["source"]["kind"], "explicit_public_github_pr_snapshot")
            self.assertNotIn("repositories", report)

    @patch("scripts.run_public_pr_inventory_audit.collect_snapshot")
    def test_cli_stops_without_a_report_when_collection_is_blocked(self, collect):
        collect.side_effect = CollectorError("public visibility could not be verified")
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "audit-report.json"
            exit_code = main(["--repo", "TRTT-VOYAGE/sample", "--output", str(output)])

            self.assertEqual(exit_code, 2)
            self.assertFalse(output.exists())


if __name__ == "__main__":
    unittest.main()
