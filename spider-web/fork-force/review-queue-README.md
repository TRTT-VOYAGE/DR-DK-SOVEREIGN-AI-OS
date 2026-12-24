# FORK_FORCE per-repository review queue

- Task: DKLP-0114
- Source: `evidence/parent-source-license-audit-2026-12-24.json`
- Coverage: 332 unique repository identities and stable IDs.
- Priority: HIGH when any repository, parent or source GitHub licence metadata is null or SPDX `NOASSERTION`; otherwise STANDARD.
- All rows begin at `NOT_STARTED`. Provenance/authorship, commercial rights, security review and technical integration remain `NOT_ASSESSED`.

This queue is triage, not a legal determination or an integration claim. GitHub licence metadata does not prove authorship, provenance, permission to copy, or commercial reuse rights. No source code is inspected or copied by this task. No fork/upstream is modified; no default branch is written; runtime remains disabled. Permitted operations are inspect/dry_run only.

Run:
```sh
python spider-web/fork-force/validation/validate_review_queue.py
python -m unittest discover -s spider-web/fork-force/tests -p "test_validate_review_queue.py" -v
```
