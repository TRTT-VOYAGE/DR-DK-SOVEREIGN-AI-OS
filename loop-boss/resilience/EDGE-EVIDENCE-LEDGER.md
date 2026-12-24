# Four-Pillar Edge Evidence Ledger

This ledger records provenance for the six logical K4 links introduced by PR #691.

- Every row binds a logical edge to the PR, exact source head, merge commit and canonical contract artifact.
- All six rows are explicitly `DESIGN_ONLY`.
- Technical, API and runtime verification flags remain false.
- The ledger is an evidence index, not proof of a live connection or failover.

Run from the repository root:

```sh
python loop-boss/resilience/validate_edge_evidence.py
python -m unittest loop-boss/tests/test_edge_evidence.py -v
```
