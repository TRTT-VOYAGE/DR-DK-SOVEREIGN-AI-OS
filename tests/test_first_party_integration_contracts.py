import copy
import unittest

from scripts.validate_first_party_integration_contracts import (
    DENIED, load_contracts, load_observation, validate_all, validate_contract, validate_observation,
)


class FirstPartyIntegrationContractTests(unittest.TestCase):
    def setUp(self):
        self.contracts = load_contracts()
        self.command = next(x for x in self.contracts if x["repository"].endswith("COMMAND-CENTER-CHAT-GPT6-"))
        self.vault = next(x for x in self.contracts if x["repository"].endswith("PRIVATE-VAULT"))

    def test_all_five_contracts_validate(self):
        self.assertEqual(validate_all(), [])

    def test_exactly_five_unique_repositories_and_ids(self):
        self.assertEqual(len(self.contracts), 5)
        self.assertEqual(len({x["repository"] for x in self.contracts}), 5)
        self.assertEqual(len({x["repository_id"] for x in self.contracts}), 5)

    def test_runtime_and_enrollment_are_disabled(self):
        for item in self.contracts:
            self.assertFalse(item["runtime_enabled"])
            self.assertEqual(item["enrollment_status"], "not_enrolled")

    def test_no_api_or_write_capability_is_granted(self):
        for item in self.contracts:
            self.assertEqual(item["allowed_api_methods"], [])
            self.assertEqual(item["allowed_endpoints"], [])
            self.assertEqual(item["allowed_operations"], ["registry_reference"])
            self.assertTrue(DENIED.issubset(set(item["denied_operations"])))

    def test_private_vault_is_sensitive_and_reference_only(self):
        self.assertEqual(self.vault["integration_mode"], "reference_only")
        self.assertEqual(self.vault["data_boundary"], "sensitive")
        self.assertIn("written authorization", self.vault["rights_boundary"])

    def test_rejects_runtime_enablement(self):
        item = copy.deepcopy(self.command)
        item["runtime_enabled"] = True
        self.assertTrue(validate_contract(item))

    def test_rejects_api_endpoint_addition(self):
        item = copy.deepcopy(self.command)
        item["allowed_endpoints"] = ["/repos/TRTT-VOYAGE/example"]
        self.assertTrue(any("no API methods/endpoints" in e for e in validate_contract(item)))

    def test_rejects_unreviewed_external_repository(self):
        item = copy.deepcopy(self.command)
        item["repository"] = "other-owner/private-repo"
        self.assertTrue(any("exact TRTT-VOYAGE" in e for e in validate_contract(item)))

    def test_rejects_secret_or_source_transfer_allowance(self):
        item = copy.deepcopy(self.command)
        item["denied_operations"].remove("secret_read")
        self.assertTrue(any("must be denied" in e for e in validate_contract(item)))

    def test_rejects_forged_short_commit_sha(self):
        item = copy.deepcopy(self.command)
        item["inspected_main_sha"] = "1234"
        self.assertTrue(any("full lowercase Git SHA" in e for e in validate_contract(item)))


    def test_step_four_observation_reconciles_to_stale_without_repinning(self):
        observation = load_observation()
        self.assertEqual(validate_observation(observation, self.contracts), [])
        self.assertEqual(observation["probe_status"], "PASS")
        self.assertEqual(observation["reconciliation_status"], "STALE")
        self.assertNotEqual(observation["observed_main_sha"], self.command["inspected_main_sha"])
        self.assertEqual(self.command["inspected_main_sha"], "3cb9e872e76e85011a806f4e371e562aef9f809f")

    def test_observation_rejects_another_repository(self):
        observation = load_observation()
        observation["repository"] = "TRTT-VOYAGE/another-repository"
        self.assertTrue(validate_observation(observation, self.contracts))

    def test_observation_rejects_contract_blob_sha_drift(self):
        observation = load_observation()
        observation["contract_blob_sha"] = "0" * 40
        self.assertTrue(any("contract blob SHA" in e for e in validate_observation(observation, self.contracts)))

    def test_observation_rejects_endpoint_expansion(self):
        observation = load_observation()
        observation["request_paths"] = observation["request_paths"] + ["/repos/example/repo/contents"]
        self.assertTrue(any("two approved GET paths" in e for e in validate_observation(observation, self.contracts)))

    def test_observation_rejects_authentication_and_runtime(self):
        for field, value in (("authentication", "token"), ("runtime_enabled", True), ("enrollment_status", "enrolled")):
            observation = load_observation()
            observation[field] = value
            with self.subTest(field=field):
                self.assertTrue(validate_observation(observation, self.contracts))

    def test_observation_rejects_forged_reconciliation_status(self):
        observation = load_observation()
        observation["reconciliation_status"] = "MATCH"
        self.assertTrue(any("must be STALE" in e for e in validate_observation(observation, self.contracts)))

    def test_observation_rejects_unexpected_fields(self):
        observation = load_observation()
        observation["token"] = "synthetic-do-not-use"
        self.assertTrue(any("unexpected field" in e for e in validate_observation(observation, self.contracts)))


    def test_observation_rejects_archived_repository(self):
        observation = load_observation()
        observation["archived"] = True
        self.assertTrue(any("archived repositories" in e for e in validate_observation(observation, self.contracts)))


if __name__ == "__main__":
    unittest.main()
