# Spider Web — README Evidence Graph

**Scan:** `TRTT-SPIDER-WEB-README-REFERENCE-SCAN-20261221`  
**Scope:** 15 Owner-approved public repositories  
**Evidence:** 15/15 README reads returned content and a source commit SHA.  
**Graph type:** README hyperlink / raw asset reference graph.

## Current measured result

- Repositories inspected: **15**
- README reads: **15/15 READ_OK**
- Evidence-backed portfolio-reference edges: **84**
- Distinct directed repository pairs: **28**
- API integration edges: **0 verified**
- Technical dependency edges: **0 verified**
- Runtime integration edges: **0 verified**

## Mermaid topology

```mermaid
flowchart LR
  R0["TRTT-LOOP-BOSS-CORE"]
  R1["TheRules"]
  R2["TRTT-LOOP-BOSS-CRM"]
  R3["TRTT-LOOP-BOSS-DISCOVERY"]
  R4["TRTT-Voyage-Publishing-Website"]
  R5["TRTT-LOOP-BOSS-AGENT-ENGINE"]
  R6["TRTT-LOOP-BOSS-GRAPH-ENGINE"]
  R7["TRTT-LOOP-BOSS-GITHUB-INSIGHTS"]
  R8["TRTT-LOOP-BOSS-FRAMEWORK"]
  R9["TRTT-LOOP-BOSS-PROJECT-DIRECTORY"]
  R10["Zero-Trust-Secret-Backup-Guardian"]
  R11["Personal-AI-Governance-Memory-Vault"]
  R12["Private-Algorithm-Free-Utility-Hub"]
  R13["TRTT-LOOP-BOSS-WORKFLOW-ENGINE"]
  R14["TRTT-AI-TEAM-PLATFORM"]
  R0 -. "README reference" .-> R4
  R0 -. "README reference" .-> R1
  R2 -. "README reference" .-> R0
  R2 -. "README reference" .-> R4
  R2 -. "README reference" .-> R3
  R2 -. "README reference" .-> R1
  R3 -. "README reference" .-> R1
  R3 -. "README reference" .-> R4
  R3 -. "README reference" .-> R12
  R3 -. "README reference" .-> R10
  R4 -. "README reference" .-> R1
  R5 -. "README reference" .-> R1
  R5 -. "README reference" .-> R4
  R6 -. "README reference" .-> R1
  R6 -. "README reference" .-> R4
  R7 -. "README reference" .-> R1
  R7 -. "README reference" .-> R4
  R8 -. "README reference" .-> R1
  R8 -. "README reference" .-> R4
  R9 -. "README reference" .-> R1
  R9 -. "README reference" .-> R4
  R10 -. "README reference" .-> R1
  R10 -. "README reference" .-> R4
  R11 -. "README reference" .-> R1
  R11 -. "README reference" .-> R4
  R12 -. "README reference" .-> R1
  R12 -. "README reference" .-> R4
  R14 -. "README reference" .-> R1
```

All dotted edges mean **portfolio reference only**. They are derived from exact README lines and do not mean one repository calls, imports, deploys, or depends on another.

## Evidence file

[readme-reference-edges.json](./readme-reference-edges.json) contains every detected edge with:
- source and target repository full names;
- source README line number;
- exact evidence excerpt;
- source README blob SHA;
- relationship classification.

## Interpretation

This is a live GitHub-source read performed during this session, not a crawler runtime execution. It discovers documented references. It does not execute repository code or infer technical integration from brand/navigation links.

**Not tested:** live application health, API calls, package imports across repositories, deployment coupling, workflow execution, tests, and scheduled refresh.
