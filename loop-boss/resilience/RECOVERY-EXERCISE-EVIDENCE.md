# Manual Recovery Exercise Evidence

This contract provides a structured, fail-closed record for documenting a human-run tabletop or controlled manual exercise against one of the ten scenarios in `recovery-playbook.json`.

## Record lifecycle

1. Copy `recovery-exercise.example.json` into a uniquely named exercise record.
2. Select an exact scenario ID and preserve its expected route from the approved playbook.
3. Record the task, repository, branch, exact head SHA, evidence reference and verification timestamp before evaluating an exercise.
4. Record only what the operator actually observed. A planned route is not an observed route.
5. A `PASS` requires a complete checkpoint, evidence references, an evidenced Owner gate and an observed route matching the playbook.
6. A `FAIL` requires a complete checkpoint and evidence. `BLOCKED` and `NOT_VERIFIED` require a reason and remain held.
7. Keep `resume_authorized=false`. Passing an exercise does not authorize recovery, merge, deployment or production activity.

## Status meanings

- `NOT_RUN`: template only; no route or evidence is claimed.
- `PASS`: the documented manual exercise met its expected route and evidence gates.
- `FAIL`: the observed route or required behavior did not meet the playbook.
- `BLOCKED`: an identified dependency or authority prevented the exercise.
- `NOT_VERIFIED`: evidence is insufficient to determine an outcome.

## Safety boundary

- Manual recordkeeping only; this contract does not execute routing or recovery.
- Automatic failover and automatic resume must remain false.
- Runtime remains `NOT_IMPLEMENTED`.
- Never include credentials, customer data or private repository metadata in exercise records.
- Do not use sample URLs or template values as evidence of a real exercise.

Run from the repository root:

```sh
python loop-boss/resilience/validate_recovery_exercise.py
python -m unittest loop-boss/tests/test_recovery_exercise.py -v
```
