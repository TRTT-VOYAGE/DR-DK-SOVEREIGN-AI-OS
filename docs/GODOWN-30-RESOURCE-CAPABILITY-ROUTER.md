# Godown 30 Resource Capability Router

## What is implemented

OS-AI now has a machine-readable capability registry for all 30 Godown candidates and a deterministic Python task-to-capability router.

- Registry: `registry/godown-resource-capabilities.json`
- Router: `scripts/godown_resource_router.py`
- Tests: `tests/test_godown_resource_router.py`

The router matches a task description against each resource's capability tags and returns ranked candidate references. It is deliberately **planning-only**: it cannot invoke a service, run a fork, open a browser, execute a CLI, publish content, access private data or modify another repository.

## Use it

```sh
python scripts/godown_resource_router.py "research recent web sources and summarize findings"
python scripts/godown_resource_router.py "review a plan and request human approval" --limit 3
python scripts/godown_resource_router.py "process long video into short clips"
```

The JSON result contains repository, category, primary language, capability description, score, license/rights risk and explicit `execution_allowed: false`.

## What the 30 resources contribute

The 30 candidates cover governance/first-party control, content and publishing, research/retrieval, browser and developer tooling, workflow/agent automation, design and approval, security/infrastructure, inference/model research, media processing and memory/privacy.

Each candidate is registered as a capability reference, not as an enabled integration. The five first-party repositories have a primary language recorded from GitHub repository metadata: OS-AI HTML, Command Center HTML, Private Vault Python, Publishing Website HTML and DR-DK-SAAS-NEW HTML. For the 25 forks, the GitHub repository metadata language field was null in this audit; the registry marks their languages `NOT_VERIFIED` rather than guessing. Their source trees must be inspected before any language claim or code adoption.

## Governance

All 30 remain `HOLD`, `runtime_enabled=false`, `execution_allowed=false`, and `source_code_transferred=false`. Three candidates have duplicate Godown snapshots and are not imported again. Other blocked/specialist-review cases include missing license, AGPL-3.0, GPL-2.0, n8n Sustainable Use/enterprise terms, severe fork drift, and proprietary Private Vault boundaries.

Before a real adapter is enabled: pin exact source commit; inspect source tree, LICENSE/NOTICE, provenance, dependencies/SBOM, security, privacy and data handling; define a narrow adapter contract; obtain per-resource Owner approval; run isolated tests; and verify the live service. No credential belongs in this registry.

## Status vocabulary

- `CAPABILITY_REGISTERED_ROUTING_ONLY`: visible to planning router, not executable.
- `NOT_VERIFIED`: evidence insufficient for a technical claim.
- `HOLD`: do not transfer, execute or enable until review and approval.
