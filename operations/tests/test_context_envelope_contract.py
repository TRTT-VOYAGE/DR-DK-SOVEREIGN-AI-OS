import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
SCHEMA = json.loads((ROOT / "governance/schemas/context-envelope.schema.json").read_text(encoding="utf-8"))
EXAMPLE = json.loads((ROOT / "resources/examples/context-envelope.example.json").read_text(encoding="utf-8"))


class ContextEnvelopeContractTests(unittest.TestCase):
    def test_schema_is_closed_versioned_draft_2020_12(self):
        self.assertEqual(SCHEMA["$schema"], "https://json-schema.org/draft/2020-12/schema")
        self.assertEqual(SCHEMA["properties"]["schema_version"]["const"], "1.0")
        self.assertIs(SCHEMA["additionalProperties"], False)

    def test_example_contains_required_item_provenance(self):
        self.assertEqual(EXAMPLE["schema_version"], "1.0")
        self.assertGreaterEqual(len(EXAMPLE["items"]), 1)
        required = {"item_id", "source_type", "source_ref", "captured_at",
                    "trust_class", "priority", "content"}
        for item in EXAMPLE["items"]:
            self.assertTrue(required.issubset(item))
            self.assertTrue(item["source_ref"])
            self.assertTrue(item["content"])

    def test_source_and_trust_classes_are_explicit_allowlists(self):
        props = SCHEMA["properties"]["items"]["items"]["properties"]
        self.assertEqual(set(props["source_type"]["enum"]), {
            "owner_supplied", "repository_file", "task_record", "approved_project_memory"
        })
        self.assertEqual(set(props["trust_class"]["enum"]), {
            "owner_instruction", "verified_project_fact", "untrusted_reference"
        })

    def test_envelope_and_item_budgets_are_bounded(self):
        self.assertEqual(SCHEMA["properties"]["items"]["maxItems"], 32)
        self.assertEqual(SCHEMA["properties"]["items"]["items"]["properties"]["content"]["maxLength"], 8000)

    def test_contract_excludes_automatic_private_history_and_runtime_claims(self):
        doc = (ROOT / "governance/docs/CONTEXT-BUILDER.md").read_text(encoding="utf-8")
        self.assertIn("Automatic access to ChatGPT conversation history", doc)
        self.assertIn("T-42 Prompt Policy Gateway PR #393", doc)
        self.assertIn("NOT IMPLEMENTED", doc)


if __name__ == "__main__":
    unittest.main()
