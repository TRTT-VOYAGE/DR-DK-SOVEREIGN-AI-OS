# Spider Web — Part 04

Build graph snapshots from registry-backed public metadata. Every edge records source, target, relationship, evidence references, observed time and confidence.

Relationship types: `NAVIGATION`, `OWNERSHIP`, `DEPENDENCY`, `API_CONTRACT`, `RUNTIME_INTEGRATION`. The latter three require direct technical evidence; names, README links and portfolio groupings are insufficient.

Reject unknown nodes, dangling references, missing provenance and unsupported runtime claims. Spider Graph Engine is a supporting structural validator, not the control plane.
