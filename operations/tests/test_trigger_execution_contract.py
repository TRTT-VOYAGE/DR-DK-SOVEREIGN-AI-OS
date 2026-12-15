import json
import unittest

from scripts.validate_trigger_execution_contract import validate


def contract_fixture():
    contract = json.loads(r'''{"schema_version":1,"contract_id":"DR-DK-TRIGGER-EXECUTION-RELIABILITY","status":"design_contract_only","runtime_enabled":false,"policy":{"owner_approval_required_for_protected_actions":true,"default_operations":["inspect","dry_run"],"no_automatic_merge":true,"no_default_branch_write":true,"no_automatic_publish_or_deploy":true},"lifecycle":{"states":["planned","inspected","implemented","tested","pr_ready","merged","verified","blocked","cancelled"],"allowed_transitions":[["planned","inspected"],["planned","blocked"],["inspected","implemented"],["inspected","blocked"],["implemented","tested"],["implemented","blocked"],["tested","pr_ready"],["tested","blocked"],["pr_ready","merged"],["pr_ready","blocked"],["merged","verified"],["merged","blocked"],["blocked","inspected"],["blocked","cancelled"]],"terminal_states":["verified","cancelled"],"evidence_gates":{"tested":["test_command","exit_code","test_run_reference"],"pr_ready":["branch","head_sha","diff_review_reference","checks_summary"],"merged":["github_merged_flag","merge_commit_sha"],"verified":["post_merge_check_reference","verified_at_utc"]},"forbidden_shortcuts":["planned->merged","implemented->verified","pr_ready->verified","cancelled->any_state"]},"idempotency":{"required":true,"key_fields":["owner","repository","work_unit_id","action","payload_sha256"],"same_key_same_payload":"return_existing_logical_result_without_duplicate_side_effect","same_key_different_payload":"reject_conflict_and_preserve_original_record","payload_hash":"SHA-256 over canonical UTF-8 JSON with deterministic key ordering"},"retry":{"max_attempts":3,"strategy":"exponential_backoff_with_cap","initial_backoff_seconds":5,"maximum_backoff_seconds":60,"retryable_errors":["rate_limit","transient_server","network_timeout"],"non_retryable_errors":["permission","validation","policy","ownership","conflict","not_found"],"destructive_or_protected_actions_retryable":false,"retry_exhaustion_state":"blocked"},"claims":{"single_active_claim_per_work_unit":true,"lease_required":true,"maximum_lease_seconds":900,"heartbeat_required":true,"expired_lease_recovery":"reconcile_prior_effects_then_reclaim_or_block","stale_worker_completion":"reject_if_lease_token_or_version_mismatch"},"checkpoint":{"required_fields":["work_unit_id","repository","branch","base_sha","head_sha","completed_step","next_step","attempt","lease_version","evidence_refs","updated_at_utc"],"append_only":true,"resume_rule":"resume_from_next_incomplete_step_after_revalidating_head_sha_and_prior_evidence"},"stop_conditions":["owner_or_repository_identity_mismatch","permission_or_policy_denial","payload_idempotency_conflict","unknown_or_untrusted_command","retry_budget_exhausted","stale_or_expired_lease","evidence_integrity_failure","private_data_or_secret_detected"]}''')
    contract["dependency_ordering"] = {
        "requires_dag": True,
        "cycle_detection_required": True,
        "unknown_dependency_policy": "block_work_unit",
        "readiness_rule": "all_dependencies_verified",
        "deterministic_topological_order": True,
    }
    contract["pause_cancel"] = {
        "pause_supported": True,
        "pause_allowed_states": ["planned", "inspected", "implemented", "tested", "pr_ready"],
        "pause_requires_checkpoint": True,
        "resume_requires_head_sha_and_evidence_revalidation": True,
        "cancel_is_terminal": True,
        "cancel_requires_owner_approval": True,
        "no_cancel_after_merged": True,
    }
    contract["dead_letter"] = {
        "enabled": False,
        "on_retry_exhaustion": "append_dead_letter_record_and_block",
        "required_fields": ["work_unit_id", "repository", "action", "payload_sha256", "attempts", "last_error_class", "evidence_refs", "created_at_utc"],
        "requeue_requires_owner_approval": True,
        "requeue_creates_new_work_unit_attempt": True,
        "automatic_requeue": False,
    }
    return contract


class TriggerExecutionContractTests(unittest.TestCase):
    def test_accepts_disabled_by_default_contract(self):
        self.assertEqual(validate(contract_fixture()), [])

    def test_rejects_runtime_activation(self):
        contract = contract_fixture()
        contract["runtime_enabled"] = True
        self.assertTrue(any("runtime disabled" in error for error in validate(contract)))

    def test_rejects_incomplete_idempotency_key(self):
        contract = contract_fixture()
        contract["idempotency"]["key_fields"].remove("payload_sha256")
        self.assertTrue(any("key fields" in error for error in validate(contract)))

    def test_rejects_automatic_retry_of_protected_actions(self):
        contract = contract_fixture()
        contract["retry"]["destructive_or_protected_actions_retryable"] = True
        self.assertTrue(any("must never retry" in error for error in validate(contract)))

    def test_rejects_unbounded_retry_budget(self):
        contract = contract_fixture()
        contract["retry"]["max_attempts"] = 100
        self.assertTrue(any("capped at three" in error for error in validate(contract)))

    def test_rejects_missing_checkpoint_fields(self):
        contract = contract_fixture()
        contract["checkpoint"]["required_fields"].remove("head_sha")
        self.assertTrue(any("checkpoint fields" in error for error in validate(contract)))

    def test_rejects_dependency_graph_without_cycle_detection(self):
        contract = contract_fixture()
        contract["dependency_ordering"]["cycle_detection_required"] = False
        self.assertTrue(any("acyclic" in error for error in validate(contract)))

    def test_rejects_automatic_dead_letter_requeue(self):
        contract = contract_fixture()
        contract["dead_letter"]["automatic_requeue"] = True
        self.assertTrue(any("manual and Owner-approved" in error for error in validate(contract)))

    def test_rejects_resume_without_evidence_revalidation(self):
        contract = contract_fixture()
        contract["pause_cancel"]["resume_requires_head_sha_and_evidence_revalidation"] = False
        self.assertTrue(any("resume must revalidate" in error for error in validate(contract)))


if __name__ == "__main__":
    unittest.main()
