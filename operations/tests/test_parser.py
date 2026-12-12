"""Acceptance tests for the read-only DCL parser skeleton."""
from pathlib import Path
import tempfile
import unittest

from src.dcl.parser import (
    ERROR_POLICY_REQUIRED,
    ERROR_UNKNOWN_KEYWORD,
    ParseResult,
    parse_file,
)


VALID_DCL = """# Valid DCL v0.1 example
diamond trtt-voyage {
  version "0.1.0"
  owner "founder"
  domain "saas-os"
}
policy eu-basic {
  allow "bKash"
  deny "crack-download"
  require-approval true
}
gate quality-gate {
  check "security-scan"
  check "test-pass"
  on-fail "block-deploy"
}
app my-shop {
  name "My Shop"
  type "ecommerce"
  region "eu"
  use-policy eu-basic
}
build my-shop from trtt-voyage
deploy my-shop to cloudflare
"""


class ParserAcceptanceTests(unittest.TestCase):
    def parse_text(self, text: str) -> ParseResult:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "case.dcl"
            path.write_text(text, encoding="utf-8")
            return parse_file(path)

    def test_1_valid_my_shop_passes(self) -> None:
        result = self.parse_text(VALID_DCL)
        self.assertEqual(result, ParseResult("PASS"))

    def test_2_uppercase_app_and_invalid_symbols_fail_e001(self) -> None:
        result = self.parse_text("APP MY-SHOP @@@")
        self.assertEqual(result.status, "FAIL")
        self.assertEqual(result.error_code, ERROR_UNKNOWN_KEYWORD)

    def test_3_app_without_policy_fails_e002(self) -> None:
        source = VALID_DCL.replace("  use-policy eu-basic\n", "")
        result = self.parse_text(source)
        self.assertEqual(result.status, "FAIL")
        self.assertEqual(result.error_code, ERROR_POLICY_REQUIRED)


if __name__ == "__main__":
    unittest.main()
