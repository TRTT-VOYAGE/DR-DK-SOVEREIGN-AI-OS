import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from code_change_planner import build_plan, validate_path


class CodeChangePlannerTests(unittest.TestCase):
    def test_orders_dependencies_deterministically(self):
        plan = build_plan({"changes": [
            {"path": "docs/guide.md", "action": "document", "summary": "Document feature", "depends_on": ["src/feature.py"]},
            {"path": "tests/test_feature.py", "action": "test", "summary": "Cover feature", "depends_on": ["src/feature.py"]},
            {"path": "src/feature.py", "action": "add", "summary": "Implement feature"},
        ]})
        self.assertEqual([x["path"] for x in plan["steps"]], ["src/feature.py", "docs/guide.md", "tests/test_feature.py"])
        self.assertFalse(plan["execution_authorized"])
        self.assertEqual(plan["status"], "PLAN_ONLY")

    def test_rejects_path_traversal(self):
        with self.assertRaises(ValueError):
            validate_path("../outside.txt")

    def test_rejects_absolute_path(self):
        with self.assertRaises(ValueError):
            validate_path("/etc/passwd")

    def test_rejects_duplicate_paths(self):
        change = {"path": "src/a.py", "action": "add", "summary": "Add"}
        with self.assertRaises(ValueError):
            build_plan({"changes": [change, change]})

    def test_rejects_unknown_dependency(self):
        with self.assertRaises(ValueError):
            build_plan({"changes": [{"path": "a.py", "action": "add", "summary": "Add", "depends_on": ["missing.py"]}]})

    def test_rejects_dependency_cycle(self):
        with self.assertRaises(ValueError):
            build_plan({"changes": [
                {"path": "a.py", "action": "add", "summary": "A", "depends_on": ["b.py"]},
                {"path": "b.py", "action": "add", "summary": "B", "depends_on": ["a.py"]},
            ]})

    def test_rejects_unsupported_action(self):
        with self.assertRaises(ValueError):
            build_plan({"changes": [{"path": "a.py", "action": "execute", "summary": "Bad"}]})

    def test_rejects_empty_or_oversized_plan(self):
        with self.assertRaises(ValueError):
            build_plan({"changes": []})
        with self.assertRaises(ValueError):
            build_plan({"changes": [{"path": "a.py", "action": "add", "summary": "x" * 501}]})

    def test_rejects_non_object_spec(self):
        with self.assertRaises(ValueError):
            build_plan([])


if __name__ == "__main__":
    unittest.main()
