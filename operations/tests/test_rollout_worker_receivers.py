import unittest

from scripts.rollout_worker_receivers import (
    is_owned_active_fork,
    select_targets,
    validate_receiver_template,
    validate_worker_template,
)


def repo(name, *, owner="TRTT-VOYAGE", fork=True, archived=False, admin=True):
    return {
        "name": name,
        "full_name": f"{owner}/{name}",
        "owner": {"login": owner},
        "fork": fork,
        "archived": archived,
        "permissions": {"admin": admin},
        "default_branch": "main",
        "size": 1,
    }


class FleetReceiverRolloutTests(unittest.TestCase):
    def test_only_owned_active_admin_forks_are_eligible(self):
        self.assertTrue(is_owned_active_fork(repo("valid")))
        self.assertFalse(is_owned_active_fork(repo("upstream", fork=False)))
        self.assertFalse(is_owned_active_fork(repo("other-owner", owner="someone-else")))
        self.assertFalse(is_owned_active_fork(repo("archived", archived=True)))
        self.assertFalse(is_owned_active_fork(repo("no-admin", admin=False)))

    def test_all_scope_selects_only_eligible_forks(self):
        items = [repo("one"), repo("two"), repo("original", fork=False)]
        self.assertEqual([x["name"] for x in select_targets(items, "ALL_OWNED_FORKS")], ["one", "two"])

    def test_batch_10_selects_sorted_maximum_ten_targets(self):
        items = [repo(f"repo-{index:02d}") for index in range(12, 0, -1)]
        selected = select_targets(items, "BATCH_10", batch_index=0)
        self.assertEqual(len(selected), 10)
        self.assertEqual([item["name"] for item in selected], [f"repo-{index:02d}" for index in range(1, 11)])

    def test_batch_10_selects_remaining_partial_batch(self):
        items = [repo(f"repo-{index:02d}") for index in range(1, 13)]
        selected = select_targets(items, "BATCH_10", batch_index=1)
        self.assertEqual([item["name"] for item in selected], ["repo-11", "repo-12"])

    def test_batch_10_rejects_negative_or_out_of_range_index(self):
        items = [repo("one")]
        with self.assertRaisesRegex(ValueError, "non-negative"):
            select_targets(items, "BATCH_10", batch_index=-1)
        with self.assertRaisesRegex(ValueError, "outside"):
            select_targets(items, "BATCH_10", batch_index=1)

    def test_single_scope_requires_exact_eligible_repository(self):
        items = [repo("opencv"), repo("original", fork=False)]
        self.assertEqual(select_targets(items, "SINGLE_REPO", "opencv")[0]["name"], "opencv")
        with self.assertRaises(ValueError):
            select_targets(items, "SINGLE_REPO", "original")

    def test_single_scope_requires_repo_name(self):
        with self.assertRaises(ValueError):
            select_targets([repo("one")], "SINGLE_REPO", "")

    def test_receiver_template_is_owner_gated_pr_only_worker(self):
        template = """repository_dispatch:
types: [drdk-os-command]
if: github.event.sender.login == 'TRTT-VOYAGE'
python3 .github/os-ai/worker.py
gh pr create
Owner review and merge are required.
"""
        validate_receiver_template(template)
        with self.assertRaises(ValueError):
            validate_receiver_template(template + "gh pr merge --auto")

    def test_worker_template_has_one_allowlisted_health_task(self):
        worker = """SUPPORTED_COMMANDS = {"os-ai-health-and-rules-sync"}
def validate_dispatch_event(event): pass
def build_artifacts(event, run_id, run_attempt): pass
HEALTH_REPORT_GENERATED
production_runtime_verified
"""
        validate_worker_template(worker)
        with self.assertRaises(ValueError):
            validate_worker_template(worker + "import subprocess")


if __name__ == "__main__":
    unittest.main()
