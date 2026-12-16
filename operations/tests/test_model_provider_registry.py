import copy
import unittest

from scripts.validate_model_provider_registry import (
    load_json, REGISTRY, validate_registry, validate_schema_files,
)


class ModelProviderRegistryTests(unittest.TestCase):
    def setUp(self):
        self.registry = load_json(REGISTRY)

    def test_committed_registry_and_schema_documents_validate(self):
        self.assertEqual(validate_registry(self.registry), [])
        self.assertEqual(validate_schema_files(), [])

    def test_only_local_ollama_is_registered(self):
        self.assertEqual([x["provider_id"] for x in self.registry["providers"]], ["ollama-local"])
        self.assertEqual(self.registry["providers"][0]["adapter"], "model_provider.OllamaProvider")

    def test_runtime_is_disabled_by_default(self):
        self.assertFalse(self.registry["default_runtime_enabled"])
        self.assertFalse(self.registry["providers"][0]["runtime_enabled"])

    def test_cloud_api_and_gpu_are_not_registered(self):
        self.assertEqual(self.registry["cloud_api_providers"], [])
        self.assertEqual(self.registry["cloud_gpu_providers"], [])

    def test_rejects_runtime_enablement(self):
        changed = copy.deepcopy(self.registry)
        changed["providers"][0]["runtime_enabled"] = True
        self.assertTrue(any("runtime-disabled" in error for error in validate_registry(changed)))

    def test_rejects_cloud_api_registration(self):
        changed = copy.deepcopy(self.registry)
        changed["cloud_api_providers"] = [{"provider_id": "remote-api"}]
        self.assertTrue(any("cloud API" in error for error in validate_registry(changed)))

    def test_rejects_cloud_gpu_registration(self):
        changed = copy.deepcopy(self.registry)
        changed["cloud_gpu_providers"] = [{"provider_id": "gpu-vm"}]
        self.assertTrue(any("cloud API" in error for error in validate_registry(changed)))

    def test_rejects_remote_endpoint_policy(self):
        changed = copy.deepcopy(self.registry)
        changed["providers"][0]["endpoint_policy"] = "internet"
        self.assertTrue(any("loopback" in error for error in validate_registry(changed)))

    def test_rejects_secret_or_paid_resource_requirement(self):
        for key in ("secrets_required", "paid_resource"):
            changed = copy.deepcopy(self.registry)
            changed["providers"][0][key] = True
            with self.subTest(key=key):
                self.assertTrue(validate_registry(changed))

    def test_rejects_restricted_data_class(self):
        changed = copy.deepcopy(self.registry)
        changed["providers"][0]["allowed_data_classes"].append("RESTRICTED")
        self.assertTrue(any("restricted data" in error for error in validate_registry(changed)))

    def test_rejects_unknown_provider(self):
        changed = copy.deepcopy(self.registry)
        changed["providers"][0]["provider_id"] = "unreviewed-provider"
        self.assertTrue(any("existing local Ollama" in error for error in validate_registry(changed)))

    def test_rejects_missing_provider_fields(self):
        changed = copy.deepcopy(self.registry)
        del changed["providers"][0]["region"]
        self.assertTrue(any("provider fields" in error for error in validate_registry(changed)))


if __name__ == "__main__":
    unittest.main()
