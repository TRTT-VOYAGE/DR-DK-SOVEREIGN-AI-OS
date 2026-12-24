# FORK_FORCE parent/source/licence metadata audit

- Task: DKLP-0113
- Source inventory: `fork-inventory-2026-12-24.json` (332-row dated search snapshot)
- Evidence: `evidence/parent-source-license-audit-2026-12-24.json`
- Method: one read-only GitHub repository metadata GET per inventory row.
- Coverage: 332/332 fetched; 332 stable repository IDs matched; 332 remain public forks; 332 parent and source identities returned.
- Repository licence metadata: 244 present, 37 SPDX `NOASSERTION`, 51 null/pending.
- Parent licence metadata: 243 present, 36 SPDX `NOASSERTION`, 53 null/pending.
- Source licence metadata: 245 present, 35 SPDX `NOASSERTION`, 52 null/pending.

## Interpretation and boundaries

GitHub's repository licence field is metadata, not a legal opinion, proof of authorship, provenance, permission to copy, or commercial reuse rights. SPDX `NOASSERTION` and null values remain unresolved. The audit did not inspect source code or repository contents. No fork or upstream was modified, no code was copied, and runtime/production activation remain disabled. Provenance, commercial rights, security review and technical integration remain NOT_ASSESSED.

Run the offline contract checks:

```sh
python spider-web/fork-force/validation/validate_fork_metadata_audit.py
python -m unittest discover -s spider-web/fork-force/tests -p "test_fork_metadata_audit.py" -v
```
