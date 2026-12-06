import ast
import json
import tempfile
import unittest
from pathlib import Path

from scripts.test_generator import TestSpecError, generate_test_module, generate_file, validate_spec

BASE = {
    "schema_version": 1,
    "title": "Account response contract",
    "fixture": {"account": {"id": "A-7", "active": True, "roles": ["owner", "editor"]}},
    "cases": [
        {"id": "account_exists", "description": "Account is present", "path": "/account", "operator": "exists"},
        {"id": "id_matches", "description": "Account id matches", "path": "/account/id", "operator": "equals", "expected": "A-7"},
        {"id": "role_present", "description": "Owner role is present", "path": "/account/roles", "operator": "includes", "expected": "owner"},
        {"id": "active_type", "description": "Active is boolean", "path": "/account/active", "operator": "type", "expected": "boolean"},
    ],
}


class TestGeneratorTests(unittest.TestCase):
    def test_generates_syntax_valid_unittest_module(self):
        source = generate_test_module(BASE)
        ast.parse(source)
        self.assertIn("class GeneratedContractTests", source)
        self.assertIn("test_account_exists", source)

    def test_generated_module_executes_and_passes(self):
        source = generate_test_module(BASE)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "generated_tests.py"
            path.write_text(source, encoding="utf-8")
            import subprocess, sys
            result = subprocess.run([sys.executable, str(path)], capture_output=True, text=True, timeout=5)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            self.assertIn("OK", result.stderr)

    def test_fixture_mismatch_generates_a_failing_assertion(self):
        spec = {**BASE, "fixture": {"account": {"id": "WRONG"}}}
        source = generate_test_module(spec)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "generated_tests.py"
            path.write_text(source, encoding="utf-8")
            import subprocess, sys
            result = subprocess.run([sys.executable, str(path)], capture_output=True, text=True, timeout=5)
            self.assertNotEqual(result.returncode, 0)

    def test_rejects_duplicate_ids_and_unsupported_operators(self):
        duplicate = {**BASE, "cases": [BASE["cases"][0], BASE["cases"][0]]}
        with self.assertRaises(TestSpecError):
            validate_spec(duplicate)
        bad = {**BASE, "cases": [{**BASE["cases"][0], "operator": "eval"}]}
        with self.assertRaises(TestSpecError):
            validate_spec(bad)

    def test_rejects_unsafe_pointer_and_bad_escape(self):
        for path in ("/__proto__/x", "/constructor/prototype", "/bad~2escape"):
            bad = {**BASE, "cases": [{**BASE["cases"][0], "path": path}]}
            with self.assertRaises(TestSpecError):
                validate_spec(bad)

    def test_rejects_bad_schema_and_unbounded_case_count(self):
        with self.assertRaises(TestSpecError):
            validate_spec({**BASE, "schema_version": 2})
        with self.assertRaises(TestSpecError):
            validate_spec({**BASE, "cases": []})
        with self.assertRaises(TestSpecError):
            validate_spec({**BASE, "cases": BASE["cases"] * 26})

    def test_rejects_oversized_input_and_non_json_values(self):
        with self.assertRaises(TestSpecError):
            validate_spec({**BASE, "fixture": {"blob": "x" * 140000}})
        with self.assertRaises(TestSpecError):
            validate_spec({**BASE, "fixture": {"bad": object()}})

    def test_refuses_to_overwrite_existing_test_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            spec_path = Path(tmp) / "spec.json"
            output = Path(tmp) / "test_generated.py"
            spec_path.write_text(json.dumps(BASE), encoding="utf-8")
            output.write_text("owner content", encoding="utf-8")
            with self.assertRaises(TestSpecError):
                generate_file(spec_path, output)
            self.assertEqual(output.read_text(encoding="utf-8"), "owner content")

    def test_generated_literals_do_not_execute_source_like_strings(self):
        payload = "__import__('os').system('echo unsafe')"
        spec = {**BASE, "fixture": {"payload": payload}, "cases": [
            {"id": "payload_literal", "description": "Source-like text remains data", "path": "/payload", "operator": "equals", "expected": payload}
        ]}
        source = generate_test_module(spec)
        ast.parse(source)
        self.assertIn(repr(payload), source)
        self.assertNotIn("os").system", source)


if __name__ == "__main__":
    unittest.main()
