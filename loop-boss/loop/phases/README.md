# TRTT LOOP Phases

The seven phase contract files define purpose, inputs, outputs, gates and stop behavior. Their sequence is fixed in contract version 1.0.0. Each phase must emit a result record; no phase may silently skip a gate.

| Phase | Contract | Gate |
|---|---|---|
| CONNECT | [01](./01-connect.json) | approved repository identity and scope |
| PLAN | [02](./02-plan.json) | GUP plan authorized and non-duplicate |
| BUILD | [03](./03-build.json) | feature branch and allowed paths |
| CHECK | [04](./04-check.json) | required checks/reviews satisfied |
| VERIFY | [05](./05-verify.json) | exact-head GitHub state and evidence |
| REPORT | [06](./06-report.json) | factual report recorded |
| REPEAT | [07](./07-repeat.json) | new independently authorized task |
