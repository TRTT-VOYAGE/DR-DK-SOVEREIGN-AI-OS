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


## Step 4 — public metadata observation and registry reconciliation

The Step 3 unauthenticated public probe completed successfully in GitHub Actions run [47627547384](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/47627547384). It observed only the approved Command Center repository and `main` branch metadata. The captured result is stored at `registry/metadata-observations/drdk-api-001-command-center.json` and references contract DRDK-FPI-002 by its immutable blob SHA.

**Reconciliation result: `STALE`, not `MATCH`.** The registry contract's inspected source SHA is `3cb9e872e76e85011a806f4e371e562aef9f809f`; the verified public main-branch SHA is `61df64eeb9a44956389ddc7aacac6ca267694e73`. The observation validator records this drift rather than silently changing the contract pin.

This observation is evidence, not a permission grant:
- DRDK-FPI-002 remains unchanged and its blob SHA remains pinned.
- `allowed_api_methods` and `allowed_endpoints` remain empty in the contract.
- `allowed_operations` remains `["registry_reference"]`.
- Enrollment remains `not_enrolled`; runtime remains disabled.
- The probe evidence records two unauthenticated GET requests only. It does not authorize recurring calls, additional endpoints, another repository, private access, or credentials.
- No source code, assets, contents, secrets, or private data were read or transferred.

A future contract re-pin requires separate Owner review of the exact source snapshot and its provenance. This Step 4 does not auto-update the Command Center adapter's immutable contract reference.

## Validation

Run:

```bash
python scripts/validate_first_party_integration_contracts.py
python -m unittest tests.test_first_party_integration_contracts -v
```

The validator uses only Python's standard library. Tests use synthetic contract objects and do not call GitHub or external services.

## Evidence boundary

The contracts pin live GitHub repository metadata and selected root documentation/license review. They are not a full source, dependency/SBOM, asset/model/data provenance, privacy or security audit. They do not prove any cross-repository runtime integration. The future adapter must be separately designed, reviewed, tested and approved.
