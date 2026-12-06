from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
WORKFLOW = ROOT / ".github/workflows/headless-content-review-pr.yml"


class HeadlessContentPrWorkflowTests(unittest.TestCase):
    def setUp(self):
        self.source = WORKFLOW.read_text(encoding="utf-8")

    def test_manual_dispatch_only_and_main_branch_guard(self):
        self.assertIn("workflow_dispatch:", self.source)
        self.assertNotIn("\n  pull_request:", self.source)
        self.assertNotIn("\n  push:", self.source)
        self.assertEqual(self.source.count("if: github.ref == 'refs/heads/main'"), 2)

    def test_build_job_is_read_only_and_uploads_artifact(self):
        build = self.source.split("  open-draft-review-pr:", 1)[0]
        self.assertIn("contents: read", build)
        self.assertNotIn("pull-requests: write", build)
        self.assertIn("actions/upload-artifact@v4", build)
        self.assertIn("python scripts/headless_content_package.py --all", build)

    def test_pr_job_has_scoped_write_permissions_and_draft_pr(self):
        proposal = self.source.split("  open-draft-review-pr:", 1)[1]
        self.assertIn("contents: write", proposal)
        self.assertIn("pull-requests: write", proposal)
        self.assertIn("actions/download-artifact@v4", proposal)
        self.assertIn("peter-evans/create-pull-request@v7", proposal)
        self.assertIn("draft: true", proposal)
        self.assertIn("automation/headless-content-review", proposal)

    def test_no_direct_push_publish_or_deploy(self):
        lowered = self.source.lower()
        self.assertNotIn("git push", lowered)
        self.assertNotIn("git commit", lowered)
        self.assertNotIn("blogger api", lowered)
        self.assertNotIn("uses: actions/deploy", lowered)
        self.assertNotIn("npm run deploy", lowered)
        self.assertIn("does not publish to blogger", lowered)

    def test_no_secret_value_is_embedded(self):
        self.assertIn("secrets.GITHUB_TOKEN", self.source)
        self.assertNotIn("ghp_", self.source)
        self.assertNotIn("github_pat_", self.source)


if __name__ == "__main__":
    unittest.main()
