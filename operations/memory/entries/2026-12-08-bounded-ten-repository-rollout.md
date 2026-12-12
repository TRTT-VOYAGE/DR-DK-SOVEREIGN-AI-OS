# Bounded ten-repository rollout scope — 2026-12-08

## Change
Added deterministic `BATCH_10` receiver-rollout selection with zero-based batch index, canonical owner/name sorting, a maximum of ten repositories per batch, and a final partial batch. The gate requires the complete live owned-fork inventory to match the registry exactly and validates enrollment/review gates for every selected target.

## First batch
The current sorted batch 0 contains ABU-TAHER, AFFiNE, ARTEX, AntennaPod, AutoGPT, AvaTax-Calc-REST-PHP, BPB-Worker-Panel, C4-PlantUML, CLI-Anything, and COMP3206MachineLearningLabs. The first is marked pilot_candidate; the remaining nine are discovered_not_enrolled. All ten still require origin/licence, permissions, security, and capability-contract review; runtime remains disabled. Therefore actual receiver rollout for batch 0 is BLOCKED by the existing safety gate.

## Verification boundary
This PR changes only OS-AI control-plane rollout selection, its workflow inputs, tests, and documentation. It does not dispatch events, install receivers in forks, modify fork default branches, merge target-repository PRs, upgrade application source, publish, deploy, or change secrets. GitHub Actions results will be recorded after checks complete; local tests are NOT TESTED in the connector-only session.
