import unittest

from scripts.validate_engine_registry import validate


class EngineRegistryMalformedInputTests(unittest.TestCase):
    def test_rejects_non_object_registry(self):
        self.assertEqual(validate([], {}), ["registry must be an object"])

    def test_rejects_non_object_engine_map(self):
        self.assertEqual(validate({}, []), ["engine_map must be an object"])

    def test_rejects_non_array_repository_records(self):
        self.assertEqual(
            validate({"repository_records": None}, {}),
            ["repository_records must be an array"],
        )

    def test_rejects_malformed_repository_record_without_crashing(self):
        self.assertEqual(
            validate({"repository_records": [None]}, {}),
            ["repository_records must contain only objects"],
        )


if __name__ == "__main__":
    unittest.main()
