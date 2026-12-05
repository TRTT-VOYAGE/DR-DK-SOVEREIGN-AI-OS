"""Governance regression tests for the fork-template editorial workflow."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
WORKFLOW = ROOT / ".github" / "workflows" / "daily-editorial-draft.yml"


class EditorialWorkflowGovernanceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = WORKFLOW.read_text(encoding="utf-8")

    def test_default_permissions_are_read_only(self):
        self.assertIn("permissions:\n  contents: read", self.source)

    def test_evidence_build_job_is_read_only(self):
        block = self.source.split("  build-draft:", 1)[1].split("  open-draft-pr:", 1)[0]
        self.assertIn("permissions:\n      contents: read", block)
        self.assertNotIn("contents: write", block)
        self.assertNotIn("pull-requests: write", block)

    def test_pr_job_has_only_required_write_permissions(self):
        block = self.source.split("  open-draft-pr:", 1)[1]
        self.assertIn("permissions:\n      contents: write\n      pull-requests: write", block)

    def test_generated_package_is_transferred_between_jobs(self):
        self.assertIn("actions/upload-artifact@v4", self.source)
        self.assertIn("actions/download-artifact@v4", self.source)
        self.assertIn("name: daily-editorial-package", self.source)

    def test_changes_are_proposed_on_a_dedicated_draft_branch(self):
        self.assertIn("peter-evans/create-pull-request@v7", self.source)
        self.assertIn("branch: automation/editorial-draft-", self.source)
        self.assertIn("draft: true", self.source)
        self.assertNotIn("git push", self.source.lower())
        self.assertNotIn("git commit", self.source.lower())

    def test_workflow_has_no_publish_or_deploy_action_steps(self):
        import re
        named_steps = re.findall(r"^\\s*-\\s+name:\\s*(.+)$", self.source, flags=re.MULTILINE)
        self.assertFalse(any(re.match(r"(?i)\\s*(publish|deploy)(?:\\s|$)", name) for name in named_steps))
        self.assertNotIn("blogger-api", self.source.lower())
        self.assertNotIn("actions/deploy", self.source.lower())


if __name__ == "__main__":
    unittest.main()
