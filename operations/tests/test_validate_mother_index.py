import copy
import json
import unittest
from pathlib import Path

from scripts.validate_mother_index import validate


def sample_index():
    sha = "a" * 40
    return {
        "schema_version": "1.0.0",
        "index_id": "test-index",
        "owner": "ABU TAHER",
        "assistant": "DIAMOND KING ASSISTANT",
        "control_repository": "TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE",
        "parent_mother_pr": "https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/649",
        "snapshot_at": "2026-12-24",
        "scope_note": "Test-only fixture; not a fleet completion claim.",
        "inventory_snapshot": {
            "accessible_repositories": 3,
            "public": 2,
            "private": 1,
            "complete_fleet_reconciliation": "NOT VERIFIED",
            "target_public_repositories": 104,
            "target_completion": "NOT VERIFIED",
        },
        "totals": {"mother_prs": 2, "merged": 1, "open": 1, "closed_unmerged": 0},
        "relationship_boundary": {
            "technical_dependencies": "NOT VERIFIED",
            "api_integrations": "NOT VERIFIED",
            "runtime_integrations": "NOT VERIFIED",
            "deployments": "NOT VERIFIED",
        },
        "records": [
            {
                "repository": {"full_name": "TRTT-VOYAGE/repo-a", "repository_id": 101, "visibility": "public", "default_branch": "main"},
                "mother_pr": {"number": 2, "url": "https://github.com/TRTT-VOYAGE/repo-a/pull/2", "title": "Mother record", "state": "merged", "head_branch": "docs/mother", "head_sha": sha, "merge_commit_sha": "b" * 40},
                "scope": {"changed_paths": ["docs/DIAMOND-KING-ENGINE-MOTHER-RECORD.md"], "relationship": "portfolio_metadata_only", "technical_dependency": "NOT VERIFIED"},
                "evidence": {"readme": "PASS", "duplicate_search": "PASS", "workflow_runs": [], "commit_statuses": [], "reviews": [], "automated_tests": "NOT TESTED", "branch_protection": "NOT VERIFIED"},
            },
            {
                "repository": {"full_name": "TRTT-VOYAGE/repo-b", "repository_id": 102, "visibility": "public", "default_branch": "main"},
                "mother_pr": {"number": 3, "url": "https://github.com/TRTT-VOYAGE/repo-b/pull/3", "title": "Mother record", "state": "open", "head_branch": "docs/mother", "head_sha": sha},
                "scope": {"changed_paths": ["docs/DIAMOND-KING-ENGINE-MOTHER-RECORD.md"], "relationship": "portfolio_metadata_only", "technical_dependency": "NOT VERIFIED"},
                "evidence": {"readme": "PASS", "duplicate_search": "PASS", "workflow_runs": [], "commit_statuses": [], "reviews": [], "automated_tests": "NOT TESTED", "branch_protection": "NOT VERIFIED"},
            },
        ],
    }


class MotherIndexValidatorTests(unittest.TestCase):
    def test_accepts_valid_mixed_state_index(self):
        self.assertEqual(validate(sample_index()), [])

    def test_accepts_real_canonical_index(self):
        root = Path(__file__).resolve().parents[2]
        data = json.loads((root / "docs/fleet/diamond-king-engine-mother-index.json").read_text(encoding="utf-8"))
        self.assertEqual(validate(data), [])

    def test_rejects_non_object(self):
        self.assertEqual(validate([]), ["index must be an object"])

    def test_rejects_duplicate_repository_identity(self):
        data = sample_index()
        data["records"][1]["repository"]["full_name"] = data["records"][0]["repository"]["full_name"]
        self.assertTrue(any("duplicate repository full_name" in error for error in validate(data)))

    def test_rejects_duplicate_repository_id(self):
        data = sample_index()
        data["records"][1]["repository"]["repository_id"] = data["records"][0]["repository"]["repository_id"]
        self.assertTrue(any("duplicate repository_id" in error for error in validate(data)))

    def test_rejects_incorrect_totals(self):
        data = sample_index()
        data["totals"]["merged"] = 2
        self.assertTrue(any("totals.merged" in error for error in validate(data)))

    def test_rejects_merged_pr_without_merge_sha(self):
        data = sample_index()
        del data["records"][0]["mother_pr"]["merge_commit_sha"]
        self.assertTrue(any("merge_commit_sha is required" in error for error in validate(data)))

    def test_rejects_unsafe_changed_path(self):
        data = sample_index()
        data["records"][0]["scope"]["changed_paths"] = ["../../private.txt"]
        self.assertTrue(any("safe relative paths" in error for error in validate(data)))

    def test_rejects_unverified_dependency_claim(self):
        data = sample_index()
        data["records"][0]["scope"]["technical_dependency"] = "VERIFIED"
        self.assertTrue(any("technical_dependency must remain NOT VERIFIED" in error for error in validate(data)))

    def test_rejects_false_fleet_completion_claim(self):
        data = sample_index()
        data["inventory_snapshot"]["target_completion"] = "VERIFIED"
        self.assertTrue(any("cannot be VERIFIED" in error for error in validate(data)))

    def test_rejects_wrong_pr_url(self):
        data = sample_index()
        data["records"][0]["mother_pr"]["url"] = "https://github.com/TRTT-VOYAGE/other/pull/2"
        self.assertTrue(any("exact repository and PR number" in error for error in validate(data)))

    def test_accepts_fork_with_explicit_provenance_and_reuse_gate(self):
        data = sample_index()
        record = data["records"][0]
        record["repository"]["fork"] = True
        record["repository"]["upstream_repository"] = "upstream/repo-a"
        record["licence"] = "MIT"
        record["provenance"] = "Owner-controlled fork; no upstream source copied."
        record["source_reuse"] = "NOT APPROVED"
        self.assertEqual(validate(data), [])

    def test_rejects_fork_without_upstream_identity(self):
        data = sample_index()
        record = data["records"][0]
        record["repository"]["fork"] = True
        record["licence"] = "MIT"
        record["provenance"] = "Fork provenance"
        record["source_reuse"] = "NOT APPROVED"
        self.assertTrue(any("upstream_repository" in error for error in validate(data)))

    def test_rejects_fork_without_licence(self):
        data = sample_index()
        record = data["records"][0]
        record["repository"]["fork"] = True
        record["repository"]["upstream_repository"] = "upstream/repo-a"
        record["provenance"] = "Fork provenance"
        record["source_reuse"] = "NOT APPROVED"
        self.assertTrue(any(".licence must be explicit" in error for error in validate(data)))

    def test_rejects_unapproved_fork_source_reuse_claim(self):
        data = sample_index()
        record = data["records"][0]
        record["repository"]["fork"] = True
        record["repository"]["upstream_repository"] = "upstream/repo-a"
        record["licence"] = "MIT"
        record["provenance"] = "Fork provenance"
        record["source_reuse"] = "APPROVED"
        self.assertTrue(any(".source_reuse must be NOT APPROVED or BLOCKED" in error for error in validate(data)))


if __name__ == "__main__":
    unittest.main()
