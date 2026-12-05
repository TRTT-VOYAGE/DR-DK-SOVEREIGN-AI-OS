# Godown → OS-AI Promotion Gate

**Owner:** Abu Taher  
**Control plane:** DR-DK SOVEREIGN AI OS 👑💎  
**Source:** `TRTT-VOYAGE/DK-IDEAS-GODOWN`  
**Status:** Metadata-only intake gate; no source code transferred.

## Purpose

This gate makes the existing T-4 promotion contract machine-checkable. It records which Godown resources are candidates and prevents a candidate from being marked transferred until rights, provenance, security and owner approval evidence are present.

## Current snapshot

- Source commit: `2fbab54d1c32673c68c2014b641aac180011d508`
- Source registry: `registry/selected-repositories.json`
- Source registry blob: `207483dcb1773c83c6c5b7d688c36083834d373b`
- Candidates: 30
- Reuse approvals: 0
- OS-AI transfers: 0
- Code copying: disabled
- Automatic transfer: disabled

The manifest is a metadata reference, not a code mirror. Candidate repositories remain independent; their code, history, workflows, secrets and deployment settings are not copied or modified.

## Required gates before any future transfer

1. **License review:** inspect the actual license text and applicable notices; API SPDX metadata alone is insufficient.
2. **Provenance review:** verify repository owner, fork parent, exact source commit and local divergence.
3. **Security review:** inspect source contents, dependencies, security advisories and workflow behavior.
4. **Owner approval:** record explicit approval for the specific candidate and proposed paths.

Only when all four gates are `PASS`, reuse is `APPROVED`, and the transfer commit and paths are recorded may a candidate be marked `TRANSFERRED`. The validator rejects premature transfer claims.

## Validation

Run:

```bash
python scripts/validate_godown_promotion.py
python -m unittest discover -s tests -p 'test_godown_promotion.py' -v
```

GitHub Actions runs these checks on relevant pull requests and pushes to `main`.

## Explicit non-goals

- No bulk import of the 30 candidates.
- No automatic fork synchronization.
- No source-code execution or dependency installation.
- No secret, account, permission, deployment or publishing changes.
- No assumption that a fork grants upstream reuse rights.

A merged PR approves this gate implementation only; it does not approve any individual resource for reuse or transfer.
