"""Contract tests for the T-44 plan contract and deterministic local library."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCHEMA_PATH = ROOT / "governance/schemas/plan-envelope.schema.json"
EXAMPLE_PATH = ROOT / "resources/examples/plan-envelope.example.json"
DOC_PATH = ROOT / "governance/docs/PLAN-GENERATOR.md"


class PlanGeneratorContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        cls.example = json.loads(EXAMPLE_PATH.read_text(encoding="utf-8"))
        cls.doc = DOC_PATH.read_text(encoding="utf-8")

    def test_schema_is_closed_and_versioned(self):
        self.assertEqual(self.schema["$schema"], "https://json-schema.org/draft/2020-12/schema")
        self.assertEqual(self.schema["properties"]["schema_version"]["const"], "1.0")
        self.assertFalse(self.schema["additionalProperties"])
        self.assertIn("execution_enabled", self.schema["required"])
        self.assertEqual(self.schema["properties"]["execution_enabled"]["const"], False)

    def test_example_matches_required_top_level_contract(self):
        self.assertEqual(set(self.example), set(self.schema["required"]))
        for key in self.schema["required"]:
            self.assertIn(key, self.example)
        self.assertEqual(self.example["status"], "proposed")
        self.assertFalse(self.example["execution_enabled"])

    def test_step_ids_are_unique_and_dependencies_resolve(self):
        steps = self.example["steps"]
        ids = [step["step_id"] for step in steps]
        self.assertEqual(len(ids), len(set(ids)))
        known = set(ids)
        for step in steps:
            self.assertRegex(step["step_id"], r"^S[0-9]{2}$")
            self.assertTrue(set(step["depends_on"]).issubset(known))
            self.assertNotIn(step["step_id"], step["depends_on"])

    def test_example_has_one_exact_target_and_narrow_scope(self):
        self.assertRegex(self.example["target"]["repository"], r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
        self.assertEqual(len(self.example["target"]), 2)
        self.assertIn("delete", self.example["scope"]["excluded_actions"])
        self.assertIn("deploy", self.example["scope"]["excluded_actions"])

    def test_contract_separates_t44_from_project_spawner(self):
        self.assertIn("does not replace the Project Spawner", self.doc)
        self.assertIn("already-defined task", self.doc)
        self.assertIn("No shell commands", self.doc)

    def test_contract_preserves_t42_and_t43_gates(self):
        self.assertIn("T-42 Prompt Policy Gateway", self.doc)
        self.assertIn("T-43 Context Builder", self.doc)
        self.assertIn("before provider creation", self.doc)

    def test_runtime_and_execution_are_not_claimed(self):
        for phrase in ("NOT IMPLEMENTED", "NOT TESTED", "execution disabled"):
            self.assertIn(phrase, self.doc)
        self.assertIn("local plan-generation library: IMPLEMENTED on `main`", self.doc)
        self.assertIn("NOT IMPLEMENTED; T-44 is not in the active trigger set", self.doc)
        self.assertNotIn("This checkpoint defines the contract only", self.doc)


if __name__ == "__main__":
    unittest.main()
