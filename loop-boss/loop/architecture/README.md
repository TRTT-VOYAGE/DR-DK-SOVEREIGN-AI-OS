# TRTT LOOP Architecture

LOOP BOSS is the sole controller. It issues a task envelope with explicit authorization and selects a permitted target. TRTT LOOP consumes that envelope, advances one phase at a time and returns a phase result. It cannot change its own authority or target.

| Component | Owns | Does not own |
|---|---|---|
| LOOP BOSS Control Plane | Authorization, routing, lifecycle, STOP/HOLD | Product implementation |
| TRTT LOOP | Phase sequencing, handoffs, bounded retry/report | Repository permissions or merge |
| Spider Web | Repository relationship evidence | Runtime dependency proof by itself |
| GUP | Child PR plan | Authorization escalation |
| BUILD | Approved code changes | Default-branch write |
| CHECKS | Policy/test/check evaluation | Waiving failed required checks |
| EVIDENCE | Immutable references and outcomes | Fabricating success |

See [lifecycle](./lifecycle.md) and [state machine](./state-machine.mmd).
