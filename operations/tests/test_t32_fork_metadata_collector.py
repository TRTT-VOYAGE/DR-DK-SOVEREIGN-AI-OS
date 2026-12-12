import unittest

from scripts.build_t32_fork_metadata_map import normalize_repository_metadata, failed_row


class T32ForkMetadataCollectorTests(unittest.TestCase):
    def test_extracts_parent_and_license_metadata_without_claiming_rights(self):
        sample = {
            "id": 10,
            "fork": True,
            "visibility": "public",
            "default_branch": "main",
            "parent": {
                "full_name": "upstream/project",
                "html_url": "https://github.com/upstream/project",
                "default_branch": "main",
                "license": {"spdx_id": "MIT", "name": "MIT License", "url": "https://example.test/license"},
            },
            "source": {"full_name": "upstream/project"},
            "license": {"spdx_id": "MIT", "name": "MIT License", "url": "https://example.test/license"},
        }
        row = normalize_repository_metadata("TRTT-VOYAGE/project", 10, sample)
        self.assertEqual(row["parent_repository"], "upstream/project")
        self.assertEqual(row["repository_license"]["spdx_id"], "MIT")
        self.assertEqual(row["parent_license"]["spdx_id"], "MIT")
        self.assertEqual(row["metadata_status"], "FETCHED")
        self.assertEqual(row["commercial_use_review"], "NOT_ASSESSED")
        self.assertEqual(row["source_authorship"], "NOT_ASSESSED")

    def test_missing_parent_and_license_are_preserved_as_unknown(self):
        row = normalize_repository_metadata("TRTT-VOYAGE/project", 11, {"id": 11, "fork": True})
        self.assertIsNone(row["parent_repository"])
        self.assertIsNone(row["repository_license"]["spdx_id"])
        self.assertIsNone(row["parent_license"]["spdx_id"])

    def test_failed_fetch_does_not_invent_parent_or_license(self):
        row = failed_row("TRTT-VOYAGE/project", 12, "FETCH_FAILED", "GitHub API HTTP 404")
        self.assertEqual(row["metadata_status"], "FETCH_FAILED")
        self.assertIsNone(row["parent_repository"])
        self.assertEqual(row["error"], "GitHub API HTTP 404")


if __name__ == "__main__":
    unittest.main()
