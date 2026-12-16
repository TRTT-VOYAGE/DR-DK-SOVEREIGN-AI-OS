"""Offline, fail-closed validation for the DR-DK model provider registry."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = ROOT / "governance/registry/model-providers.json"
SCHEMA_DIR = ROOT / "governance/schemas"
SCHEMA_FILES = (
    "model-provider-registry.schema.json",
    "model-request.schema.json",
    "provider-result.schema.json",
    "provider-capability.schema.json",
)
EXPECTED_HOSTS = ["127.0.0.1", "localhost", "::1"]


def load_json(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path.name} must contain a JSON object")
    return value


def validate_registry(registry: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    required = {"schema_version", "registry_id", "system", "default_runtime_enabled",
                "default_route", "providers", "cloud_api_providers", "cloud_gpu_providers", "policy"}
    if set(registry) != required:
        errors.append("registry fields must exactly match the versioned contract")
        return errors
    if registry["schema_version"] != "1.0" or registry["registry_id"] != "DRDK-MODEL-PROVIDERS":
        errors.append("registry identity/version mismatch")
    if registry["system"] != "DR-DK-SOVEREIGN-AI-OS":
        errors.append("registry system identity mismatch")
    if registry["default_runtime_enabled"] is not False:
        errors.append("default runtime must remain disabled")
    if registry["default_route"] != "blocked_until_explicit_activation":
        errors.append("default route must fail closed until explicit activation")
    if registry["cloud_api_providers"] != [] or registry["cloud_gpu_providers"] != []:
        errors.append("cloud API and cloud GPU providers must remain unregistered in this phase")
    providers = registry["providers"]
    if not isinstance(providers, list) or len(providers) != 1:
        errors.append("exactly one existing local provider is allowed in this phase")
        return errors
    provider = providers[0]
    if not isinstance(provider, dict):
        return errors + ["provider record must be an object"]
    expected = {"provider_id", "service_type", "adapter", "status", "runtime_enabled",
                "endpoint_policy", "allowed_hosts", "allowed_schemes", "allowed_data_classes",
                "secrets_required", "paid_resource", "region", "approval_reference", "notes"}
    if set(provider) != expected:
        errors.append("provider fields must exactly match the provider contract")
        return errors
    if provider["provider_id"] != "ollama-local" or provider["service_type"] != "local_model_runtime":
        errors.append("only the existing local Ollama provider may be registered")
    if provider["adapter"] != "model_provider.OllamaProvider":
        errors.append("provider adapter must point to the existing Ollama implementation")
    if provider["status"] != "approved_disabled" or provider["runtime_enabled"] is not False:
        errors.append("local provider must remain approved_disabled and runtime-disabled")
    if provider["endpoint_policy"] != "loopback_only" or provider["allowed_hosts"] != EXPECTED_HOSTS:
        errors.append("local provider must be restricted to the three loopback host names")
    if provider["allowed_schemes"] != ["http"]:
        errors.append("local Ollama scheme must remain HTTP loopback only")
    if not isinstance(provider["allowed_data_classes"], list) or "RESTRICTED" in provider["allowed_data_classes"]:
        errors.append("restricted data must not be routed through this provider contract")
    if provider["secrets_required"] is not False or provider["paid_resource"] is not False:
        errors.append("registry must not require secrets or paid resources")
    if provider["region"] is not None:
        errors.append("local provider region must remain unknown/null")
    policy = registry["policy"]
    expected_policy = {"unknown_provider": "reject", "automatic_external_fallback": False,
                       "private_or_restricted_external_transfer": "deny",
                       "paid_resources_without_owner_approval": "deny",
                       "secret_values_in_registry": False}
    if policy != expected_policy:
        errors.append("registry policy must retain all fail-closed defaults")
    return errors


def validate_schema_files() -> list[str]:
    errors: list[str] = []
    for name in SCHEMA_FILES:
        try:
            schema = load_json(SCHEMA_DIR / name)
        except (OSError, json.JSONDecodeError, ValueError) as exc:
            errors.append(f"{name}: {exc}")
            continue
        if schema.get("$schema") != "https://json-schema.org/draft/2020-12/schema":
            errors.append(f"{name}: JSON Schema Draft 2020-12 declaration missing")
        if schema.get("type") != "object" or schema.get("additionalProperties") is not False:
            errors.append(f"{name}: root must be a closed object")
        if not isinstance(schema.get("required"), list) or not schema["required"]:
            errors.append(f"{name}: required field list missing")
        if not isinstance(schema.get("properties"), dict):
            errors.append(f"{name}: properties object missing")
    return errors


def main() -> int:
    try:
        registry = load_json(REGISTRY)
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        print(f"FAIL: cannot load registry: {exc}")
        return 1
    errors = validate_registry(registry) + validate_schema_files()
    if errors:
        print("\n".join(f"FAIL: {error}" for error in errors))
        return 1
    print("PASS: one local Ollama provider; cloud providers absent; runtime disabled; four schema documents valid at structural level.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
