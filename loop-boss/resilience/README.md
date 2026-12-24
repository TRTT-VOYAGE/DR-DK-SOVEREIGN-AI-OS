# Four-Pillar Resilience — Bridge / Stair / Spider Web / Loop

The four pillars form a fully connected K4 graph: every pillar has a direct, bidirectional logical link to each of the other three. This is stronger than a single chain.

- Bridge ↔ Stair: verified handoff enters ordered stages.
- Stair ↔ Spider Web: stage lineage and evidence are graph-addressable.
- Spider Web ↔ Loop: graph state returns to the controller/checkpoint cycle.
- Loop ↔ Bridge: handoffs, missing links and recovery checkpoints are retained.
- The two additional cross-links (Bridge ↔ Spider Web and Stair ↔ Loop) provide alternate paths.

## Failure behavior

The offline validator proves graph connectivity after removal of any one of the six links and after removal of any one pillar. If a link or pillar is unavailable, the remaining topology still has a path. This is a topology property, not proof of live runtime failover.

Recovery is evidence-led and manual/gated: mark the edge or node DEGRADED without erasing history; select an alternate path; reconcile task ID, repository, branch and exact head SHA against the latest verified checkpoint; HOLD on stale evidence or missing authority; resume only after the normal LOOP BOSS / Owner gates pass.

## Safety and implementation boundary

- No automatic failover, automatic merge, permission escalation or authorization renewal.
- No background daemon, scheduler or infinite loop.
- The graph and validator are a documented/offline design; live runtime wiring is NOT IMPLEMENTED.
- Every implemented link must later carry evidence references, exact repository/PR/commit identity and a last-verified timestamp.
- A disconnected, dangling or unsupported technical/runtime edge must be rejected rather than inferred from names or README links.

Run:

```sh
python loop-boss/resilience/validate_four_pillar_resilience.py
python -m unittest loop-boss/tests/test_four_pillar_resilience.py -v
```

## Manual recovery exercise evidence

Use [RECOVERY-EXERCISE-EVIDENCE.md](RECOVERY-EXERCISE-EVIDENCE.md) and the [JSON Schema](recovery-exercise.schema.json) to record a human-run exercise. The checked-in example is deliberately `NOT_RUN`; it is not evidence that a drill occurred.

Run:

```sh
python loop-boss/resilience/validate_recovery_exercise.py
python -m unittest loop-boss/tests/test_recovery_exercise.py -v
```
