import json
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path

from scripts.os_ai_worker import build_artifacts


def valid_event():
    return {
        "sender": {"login": "TRTT-VOYAGE"},
        "client_payload": {
            "origin": "DR-DK-SOVEREIGN-AI-OS",
            "command": "os-ai-health-and-rules-sync",
            "note": "Owner-approved fleet health check",
        },
        "repository": {
            "full_name": "TRTT-VOYAGE/opencv",
            "html_url": "https://github.com/TRTT-VOYAGE/opencv",
            "owner": {"login": "TRTT-VOYAGE"},
            "fork": True,
            "archived": False,
            "default_branch": "5.x",
            "visibility": "public",
            "parent": {
                "full_name": "opencv/opencv",
                "html_url": "https://github.com/opencv/opencv",
                "license": {"spdx_id": "Apache-2.0", "name": "Apache License 2.0"},
            },
        },
    }


class OsAiWorkerTests(unittest.TestCase):
    def test_builds_manifest_and_report_with_repository_checks(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "README.md").write_text(
                "# Project\n\n## Code Overview\nArchitecture and setup.\n"
                "## Original Creator & Upstream Attribution\n"
                "Original project: opencv/opencv\n"
                "Upstream: https://github.com/opencv/opencv\n"
                "Licence: Apache-2.0\n"
                "Fork: https://github.com/TRTT-VOYAGE/opencv\n"
                "Changes made by TRTT Voyage: added the OS-AI health report integration.\n",
                encoding="utf-8",
            )
            (root / "LICENSE").write_text("SPDX-License-Identifier: Apache-2.0\nLicense text\n", encoding="utf-8")
            (root / "package.json").write_text('{"name":"sample"}\n', encoding="utf-8")
            workflow_dir = root / ".github" / "workflows"
            workflow_dir.mkdir(parents=True)
            (root / "package-lock.json").write_text("{}\n", encoding="utf-8")
            (root / "CODEOWNERS").write_text("* @TRTT-VOYAGE\n", encoding="utf-8")
            (root / "SECURITY.md").write_text("# Security\n", encoding="utf-8")
            (root / ".github" / "dependabot.yml").write_text("version: 2\n", encoding="utf-8")
            (workflow_dir / "ci.yml").write_text("name: CI\n", encoding="utf-8")
            for workflow in ("codeql-analysis.yml", "gitleaks.yml", "dependency-review.yml", "trivy-container.yml"):
                (workflow_dir / workflow).write_text("name: security check\n", encoding="utf-8")

            manifest, report, manifest_path, report_path = build_artifacts(
                valid_event(), "123456", "1",
                root=root,
                now=datetime(2026, 12, 8, tzinfo=timezone.utc),
            )

            self.assertEqual(manifest_path, ".github/os-ai/manifest.json")
            self.assertEqual(report_path, ".github/os-ai/reports/health-123456-1.json")
            self.assertEqual(manifest["repository"], "TRTT-VOYAGE/opencv")
            self.assertEqual(manifest["upstream"], "opencv/opencv")
            self.assertFalse(manifest["production_runtime_verified"])
            self.assertEqual(report["result"], "HEALTH_REPORT_GENERATED")
            self.assertTrue(report["checks"]["readme_present"])
            self.assertTrue(report["checks"]["code_overview_present"])
            self.assertTrue(report["checks"]["original_creator_attribution_section_present"])
            self.assertTrue(report["checks"]["license_file_present"])
            self.assertEqual(report["checks"]["license_files"][0]["path"], "LICENSE")
            self.assertEqual(report["checks"]["declared_spdx_identifiers"], ["Apache-2.0"])
            self.assertEqual(report["checks"]["upstream_provenance"]["upstream_license_spdx_id"], "Apache-2.0")
            self.assertTrue(report["checks"]["upstream_provenance"]["original_creator_attribution_complete"])
            self.assertTrue(report["checks"]["upstream_provenance"]["fork_spdx_matches_upstream"])
            self.assertTrue(all(report["checks"]["upstream_provenance"]["attribution_evidence"].values()))
            self.assertFalse(report["checks"]["upstream_provenance"]["legal_compatibility_reviewed"])
            self.assertEqual(
                report["checks"]["security_workflow_signals"],
                {
                    "codeql_workflow_files": ["codeql-analysis.yml"],
                    "secret_scanning_workflow_files": ["gitleaks.yml"],
                    "dependency_scanning_workflow_files": ["dependency-review.yml"],
                    "container_scanning_workflow_files": ["trivy-container.yml"],
                },
            )
            self.assertIn("Filename-based workflow inventory only", report["checks"]["security_workflow_signal_note"])
            self.assertEqual(report["checks"]["project_manifests"], ["package.json"])
            self.assertEqual(report["checks"]["root_lockfiles"], ["package-lock.json"])
            self.assertEqual(report["checks"]["governance"], {
                "codeowners_present": True,
                "security_policy_present": True,
                "dependabot_config_present": True,
            })
            self.assertEqual(report["checks"]["warnings"], [])

    def test_reports_missing_upstream_license_and_attribution_without_claiming_compliance(self):
        event = valid_event()
        event["repository"]["parent"] = {"full_name": "upstream/project"}
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "README.md").write_text("# Project\n", encoding="utf-8")
            _, report, _, _ = build_artifacts(event, "123", "1", root=root)
            provenance = report["checks"]["upstream_provenance"]
            self.assertFalse(provenance["upstream_license_metadata_available"])
            self.assertFalse(provenance["original_creator_attribution_complete"])
            self.assertFalse(provenance["legal_compatibility_reviewed"])
            self.assertIn("UPSTREAM_LICENSE_METADATA_UNAVAILABLE", report["checks"]["warnings"])
            self.assertIn("UPSTREAM_ATTRIBUTION_INCOMPLETE", report["checks"]["warnings"])

    def test_reports_spdx_mismatch_without_claiming_legal_noncompliance(self):
        event = valid_event()
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "LICENSE").write_text(
                "SPDX-License-Identifier: MIT\\n", encoding="utf-8"
            )
            _, report, _, _ = build_artifacts(event, "123", "1", root=root)
            provenance = report["checks"]["upstream_provenance"]
            self.assertFalse(provenance["fork_spdx_matches_upstream"])
            self.assertIn("LICENSE_SPDX_DECLARATION_MISMATCH", report["checks"]["warnings"])
            self.assertFalse(provenance["legal_compatibility_reviewed"])

    def test_preserves_existing_manifest_fields(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            manifest_dir = root / ".github" / "os-ai"
            manifest_dir.mkdir(parents=True)
            (manifest_dir / "manifest.json").write_text(
                json.dumps({"owner_note": "keep this", "custom": {"enabled": True}}),
                encoding="utf-8",
            )
            manifest, _, _, _ = build_artifacts(valid_event(), "123", "1", root=root)
            self.assertEqual(manifest["owner_note"], "keep this")
            self.assertEqual(manifest["custom"], {"enabled": True})

    def test_rejects_non_owner_sender(self):
        event = valid_event()
        event["sender"]["login"] = "someone-else"
        with self.assertRaisesRegex(ValueError, "sender"):
            build_artifacts(event, "123", "1")

    def test_rejects_unknown_command_even_when_slug_is_valid(self):
        event = valid_event()
        event["client_payload"]["command"] = "run-arbitrary-code"
        with self.assertRaisesRegex(ValueError, "allowlist"):
            build_artifacts(event, "123", "1")

    def test_rejects_non_fork_or_wrong_owner(self):
        event = valid_event()
        event["repository"]["fork"] = False
        with self.assertRaisesRegex(ValueError, "owned fork"):
            build_artifacts(event, "123", "1")
        event = valid_event()
        event["repository"]["owner"]["login"] = "upstream-owner"
        with self.assertRaisesRegex(ValueError, "owned fork"):
            build_artifacts(event, "123", "1")

    def test_rejects_archived_repositories(self):
        event = valid_event()
        event["repository"]["archived"] = True
        with self.assertRaisesRegex(ValueError, "archived"):
            build_artifacts(event, "123", "1")

    def test_rejects_path_like_run_ids(self):
        with self.assertRaisesRegex(ValueError, "numeric"):
            build_artifacts(valid_event(), "../escape", "1")

    def test_refuses_to_overwrite_unreadable_existing_manifest(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            manifest_dir = root / ".github" / "os-ai"
            manifest_dir.mkdir(parents=True)
            (manifest_dir / "manifest.json").write_text("{invalid", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "unreadable"):
                build_artifacts(valid_event(), "123", "1", root=root)


if __name__ == "__main__":
    unittest.main()
