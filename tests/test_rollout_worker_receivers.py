import unittest

from scripts.rollout_worker_receivers import (
    is_owned_active_fork,
    select_targets,
    validate_receiver_template,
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

    def test_single_scope_requires_exact_eligible_repository(self):
        items = [repo("opencv"), repo("original", fork=False)]
        self.assertEqual(select_targets(items, "SINGLE_REPO", "opencv")[0]["name"], "opencv")
        with self.assertRaises(ValueError):
            select_targets(items, "SINGLE_REPO", "original")

    def test_single_scope_requires_repo_name(self):
        with self.assertRaises(ValueError):
            select_targets([repo("one")], "SINGLE_REPO", "")

    def test_receiver_template_is_owner_gated_and_receipt_only(self):
        template = """repository_dispatch:
types: [drdk-os-command]
if: github.event.sender.login == 'TRTT-VOYAGE'
RECEIPT_ONLY_NOT_EXECUTED
Owner review and merge are required.
"""
        validate_receiver_template(template)
        with self.assertRaises(ValueError):
            validate_receiver_template(template + "gh pr merge --auto")


if __name__ == "__main__":
    unittest.main()
