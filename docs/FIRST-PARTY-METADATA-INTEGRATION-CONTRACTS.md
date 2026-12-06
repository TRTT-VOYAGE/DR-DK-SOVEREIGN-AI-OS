# First-Party Metadata Integration Contracts

**Status:** metadata registry proposal only — no enrollment, runtime, API access or source transfer is enabled.

## Why this exists

The repository already has a general repository capability contract and a read-only GitHub metadata adapter. This addition does not duplicate that runtime adapter or turn on remote access. It pins five first-party repository identities in a stricter, offline-validated contract format so future adapter work cannot silently expand permissions.

## Five contracts

| Contract | Repository | Mode | Data boundary |
|---|---|---|---|
| DRDK-FPI-001 | DR-DK-SOVEREIGN-AI-OS | self_reference | internal |
| DRDK-FPI-002 | Command Center | metadata_adapter_candidate | public |
| DRDK-FPI-003 | Private Vault | reference_only | sensitive |
| DRDK-FPI-004 | Publishing Website | metadata_adapter_candidate | public |
| DRDK-FPI-005 | DR-DK-SAAS-NEW | metadata_adapter_candidate | internal |

Each record includes exact owner/name, immutable GitHub repository ID, `main` branch, inspected main SHA, visibility, rights boundary and evidence status. The SHA pins are the inspected snapshots; re-pin and repeat review before any implementation.

## Hard boundary

Every contract is deliberately constrained to:

- `allowed_operations: ["registry_reference"]`
- `allowed_api_methods: []`
- `allowed_endpoints: []`
- `enrollment_status: "not_enrolled"`
- `runtime_enabled: false`
- `source_access: "metadata_reference_only"`

Code copy, asset copy, source sync, secret access, private-data transfer, writes, publishing, deployment, deletion and force push are denied. Owner approval is required before any later scope can be proposed.

Private Vault is always `reference_only` with a `sensitive` data boundary. Its proprietary license and protected data are not an integration grant. No content, memory, recovery data or backup is exposed through these contracts.

## Validation

Run:

```bash
python scripts/validate_first_party_integration_contracts.py
python -m unittest tests.test_first_party_integration_contracts -v
```

The validator uses only Python's standard library. Tests use synthetic contract objects and do not call GitHub or external services.

## Evidence boundary

The contracts pin live GitHub repository metadata and selected root documentation/license review. They are not a full source, dependency/SBOM, asset/model/data provenance, privacy or security audit. They do not prove any cross-repository runtime integration. The future adapter must be separately designed, reviewed, tested and approved.
