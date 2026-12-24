# DIAMOND KING ENGINE — Mother PR Index

**Owner:** ABU TAHER  
**Engineering partner:** DIAMOND KING ASSISTANT  
**Parent Mother PR:** [TRTT-LOOP-BOSS-CORE #649](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/649)  
**Snapshot:** 2026-12-24

## Purpose

This index gives the central Engine one auditable, machine-readable pointer to twenty repository-specific Mother PRs. Each target repository retains its own source history and Mother record. The index does not copy source code or create runtime integrations.

## Current batch evidence

- Mother PR records: 20
- Merged and post-merge read-back verified: 17
- Open: 3
- Changed scope per Mother PR: one documentation file
- Technical dependencies, API integrations, runtime integrations and deployments: NOT VERIFIED
- Automated tests for the documentation-only Mother records: NOT TESTED unless a specific workflow result is listed in the JSON index.
- Branch-protection state: NOT VERIFIED where the GitHub integration could not read the endpoint.

## Mother PR register

| Repository | Mother PR | State |
|---|---:|---|
| TRTT-VOYAGE-CRM | [#6](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-CRM/pull/6) | MERGED |
| trtt-erp-crm-business-platform | [#6](https://github.com/TRTT-VOYAGE/trtt-erp-crm-business-platform/pull/6) | MERGED — main read-back PASS |
| trtt-telegram-bot-miniapp-platform | [#5](https://github.com/TRTT-VOYAGE/trtt-telegram-bot-miniapp-platform/pull/5) | MERGED |
| TRTT-AIOS-FACTORY-CONTROL-PLANE | [#6](https://github.com/TRTT-VOYAGE/TRTT-AIOS-FACTORY-CONTROL-PLANE/pull/6) | MERGED |
| TRTT-AIOS-REPOSITORY-REGISTRY | [#6](https://github.com/TRTT-VOYAGE/TRTT-AIOS-REPOSITORY-REGISTRY/pull/6) | MERGED |
| TRTT-VOYAGE-Decision-Evidence-Logs | [#6](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-Decision-Evidence-Logs/pull/6) | MERGED — main read-back PASS |
| TRTT-AIOS-QUALITY-GATES | [#6](https://github.com/TRTT-VOYAGE/TRTT-AIOS-QUALITY-GATES/pull/6) | MERGED |
| TRTT-VOYAGE-AGENT-WORK | [#7](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-AGENT-WORK/pull/7) | MERGED — main read-back PASS |
| TRTT-LOOP-BOSS-CRM | [#60](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CRM/pull/60) | MERGED — main read-back + CRM workflow PASS |
| TRTT-LOOP-BOSS-GRAPH-ENGINE | [#8](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-GRAPH-ENGINE/pull/8) | MERGED — main read-back + graph workflow PASS |
| TRTT-AIOS-GITOPS-ENGINE | [#9](https://github.com/TRTT-VOYAGE/TRTT-AIOS-GITOPS-ENGINE/pull/9) | OPEN — Owner review/merge |
| TRTT-AIOS-BLUEPRINT-ENGINE | [#30](https://github.com/TRTT-VOYAGE/TRTT-AIOS-BLUEPRINT-ENGINE/pull/30) | OPEN — Owner review/merge |
| trtt-legacy | [#7](https://github.com/TRTT-VOYAGE/trtt-legacy/pull/7) | OPEN — Owner review |
| Agent-Reach (fork of Panniantong/Agent-Reach) | [#1](https://github.com/TRTT-VOYAGE/Agent-Reach/pull/1) | MERGED — main read-back PASS |
| app-store-compliance (fork of mjmirza/app-store-compliance) | [#2](https://github.com/TRTT-VOYAGE/app-store-compliance/pull/2) | MERGED — main read-back PASS |
| aureuserp (fork of aureuserp/aureuserp) | [#1](https://github.com/TRTT-VOYAGE/aureuserp/pull/1) | MERGED — main read-back PASS |
| autoclip (fork of zhouxiaoka/autoclip) | [#2](https://github.com/TRTT-VOYAGE/autoclip/pull/2) | MERGED — main read-back PASS |
| bengalgram-ai-automation (fork of zenjahid/bengalgram-ai-automation) | [#1](https://github.com/TRTT-VOYAGE/bengalgram-ai-automation/pull/1) | MERGED — main read-back PASS; licence unresolved |
| crm (fork of frappe/crm) | [#1](https://github.com/TRTT-VOYAGE/crm/pull/1) | MERGED — develop read-back PASS |
| DeepTutor (fork of HKUDS/DeepTutor) | [#2](https://github.com/TRTT-VOYAGE/DeepTutor/pull/2) | MERGED — main read-back PASS |

## Merge-state reconciliation

Five previously Owner-gated Mother PRs were re-queried on 2026-12-24 and now report `merged: true`. Their Mother records were read back from each repository's `main` branch. Two repositories returned successful post-merge workflows (ClientFlow CRM Persistence Tests and Graph Topology Contract); the other three returned no post-merge workflow runs.

## Additional Mother batch — fork provenance

Seven public Owner-controlled forks were registered as metadata-only nodes. Their upstream identities and licence states are recorded in the JSON index. These are not original TRTT implementations; no upstream source, binaries, assets, credentials, customer records or learner data were copied. BengalGram's missing licence blocks future source reuse.

## Recursive PR lineage

[Mother contract #649](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/649) → [Child index #651](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/651) → [Grandchild validator #652](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/652) → [next-generation index extension #653](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/653).

The validator tests the canonical index in CI and preserves the distinction between portfolio membership and technical integration.

## Relationship and safety rules

- Mother records establish portfolio metadata links only.
- README links and common ownership do not prove technical dependencies.
- No private source, credentials, personal records or customer data are copied.
- Never mark an in-progress workflow PASS.
- Never merge a PR whose repository rules reserve merge authority to the Owner.
- Reconcile the complete fleet inventory before making any 104/104 claim.

## Inventory caveat

The connected-account listing returned 100 repositories in the queried page: 99 public and 1 private. This is a bounded snapshot, not a verified complete 104-public-repository inventory. See the JSON for the exact snapshot source and evidence state.

## Machine-readable sources

- [Mother PR index JSON](./diamond-king-engine-mother-index.json)
- [JSON Schema](./diamond-king-engine-mother-index.schema.json)

## Offline validation

Validate the machine-readable index and its evidence boundaries without network access:

```bash
PYTHONPATH=operations python -m unittest discover -s operations/tests -p 'test_validate_mother_index.py' -v
PYTHONPATH=operations python operations/scripts/validate_mother_index.py
```

The validator checks repository identity uniqueness, PR URL/number consistency, commit SHA shape, merged-state evidence, safe relative paths, metadata-only relationship labels, evidence fields, record-derived totals, and explicit upstream/licence/source-reuse provenance for forked repositories. It intentionally does not query GitHub or infer live technical integrations.
