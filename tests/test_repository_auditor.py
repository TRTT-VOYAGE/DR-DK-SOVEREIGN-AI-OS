import unittest
from urllib.parse import parse_qs, urlsplit

from tools.repository_auditor import classify_link, extract_links, permission_flags, provenance_fields, redact_url


class AuditorTests(unittest.TestCase):
    def test_extracts_markdown_and_bare_links(self):
        text = "[site](https://example.com/a) and <https://example.org> plus https://example.net/x"
        self.assertEqual(
            extract_links(text),
            ["https://example.com/a", "https://example.org", "https://example.net/x"],
        )

    def test_relative_paths_are_not_claimed_checked(self):
        self.assertEqual(classify_link("../docs/guide.md"), "RELATIVE_NOT_CHECKED")

    def test_auth_and_non_http_classification(self):
        self.assertEqual(classify_link("mailto:team@example.com"), "NON_HTTP_OR_ANCHOR")
        self.assertEqual(classify_link("https://example.com"), "HTTP_CHECK_PENDING")

    def test_redacts_sensitive_query_values(self):
        value = redact_url("https://example.com/path?token=abc&lang=bn&api_key=xyz")
        self.assertNotIn("abc", value)
        self.assertNotIn("xyz", value)
        query = parse_qs(urlsplit(value).query)
        self.assertEqual(query["token"], ["[REDACTED]"])
        self.assertEqual(query["api_key"], ["[REDACTED]"])
        self.assertEqual(query["lang"], ["bn"])

    def test_strips_url_userinfo(self):
        value = redact_url("https://user:pass@example.com/path")
        self.assertNotIn("user", value)
        self.assertNotIn("pass", value)

    def test_permission_flags_capture_explicit_capabilities(self):
        self.assertEqual(
            permission_flags({"permissions": {"admin": True, "maintain": False, "push": True, "triage": True, "pull": True}}),
            {"admin": True, "maintain": False, "push": True, "triage": True, "pull": True},
        )

    def test_provenance_preserves_explicit_fork_and_license(self):
        self.assertEqual(
            provenance_fields({
                "fork": True,
                "parent": {"full_name": "upstream/project"},
                "source": {"full_name": "upstream/project"},
                "license": {"spdx_id": "MIT"},
            }),
            {
                "fork": True,
                "parent": "upstream/project",
                "source": "upstream/project",
                "license_spdx": "MIT",
                "license_state": "DECLARED",
            },
        )

    def test_missing_provenance_stays_unknown(self):
        self.assertEqual(
            provenance_fields({}),
            {
                "fork": None,
                "parent": None,
                "source": None,
                "license_spdx": None,
                "license_state": "METADATA_MISSING",
            },
        )

    def test_unclassified_license_is_not_called_missing_metadata(self):
        self.assertEqual(
            provenance_fields({"fork": False, "license": None}),
            {
                "fork": False,
                "parent": None,
                "source": None,
                "license_spdx": None,
                "license_state": "UNCLASSIFIED_OR_UNLICENSED",
            },
        )

    def test_missing_permissions_remain_unknown(self):
        self.assertEqual(
            permission_flags({}),
            {"admin": None, "maintain": None, "push": None, "triage": None, "pull": None},
        )


if __name__ == "__main__":
    unittest.main()
