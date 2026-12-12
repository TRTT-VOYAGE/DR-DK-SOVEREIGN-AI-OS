# T-3 — Godown Promotion Batch 01: Provenance and Rights Preflight

**Date:** 2026-12-08  
**Destination:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`  
**Source workspace:** `TRTT-VOYAGE/DK-IDEAS-GODOWN`  
**Evidence ledger:** `registry/godown-promotion-batch-01.json`  
**Status:** PRE-FLIGHT RECORDED · ALL 10 HOLD · ZERO TRANSFERS

## Scope and method

This is candidates 01–10 from the 30-resource promotion blueprint, not the separate alphabetical 251-repository receiver rollout. Live GitHub metadata was checked for canonical owner, repository ID where public, visibility, default branch, archived/fork status and exact branch-head SHA. For public candidates, root README and license evidence were inspected where present. For forks, the upstream parent repository ID, parent default-branch SHA and GitHub compare result were checked.

No source code was copied, installed, built, executed or modified. No target repository settings, workflows, secrets or production configuration were changed. The private candidate at position 03 was checked at repository metadata level only; its identity, URL, repository ID, commit SHA and contents are intentionally omitted from this public evidence file.

## Source snapshot integrity

- Current Godown `main` SHA observed: `040118122039f60305705a2edcb07f27b19e545b`.
- `registry/selected-repositories.json` blob SHA: `207483dcb1773c83c6c5b7d688c36083834d373b`.
- Earlier recorded inventory snapshot commit: `2fbab54d1c32673c68c2014b641aac180011d508`.
- The selected-repositories registry blob is unchanged from the earlier recorded snapshot. The current main commit has advanced; the ledger records both rather than silently treating the old snapshot as current.
- Ten candidates: five first-party, five forks. All ten remain HOLD / NOT_TRANSFERRED.

## Batch 01 decisions

| Candidate | Live evidence | Rights / provenance finding | Proposed treatment | Decision |
|---|---|---|---|---|
| 01 — OS-AI self-reference | Public, non-fork, main SHA pinned; first-party scoped MIT notice inspected | Control-plane self-reference; not a transfer target. MIT scope excludes third-party material | SELF_REFERENCE_NO_TRANSFER | HOLD |
| 02 — Command Center | Public, non-fork, main SHA pinned; README and first-party scoped MIT notice inspected | Owner-facing trigger console/workflow archive; no per-file provenance, dependency or security audit | Integration contract after review | HOLD |
| 03 — restricted private source | Metadata only; identity and all content details redacted | Private boundary; no contents, file names, URL, repository ID or commit SHA accessed or recorded | Reference only; blocked | HOLD |
| 04 — Publishing Website | Public, non-fork, main SHA pinned; README and scoped MIT notice inspected | Licence excludes trademarks, brand identity, editorial content, photos, video, fonts and third-party material; Blogger publishing not tested | Integration contract after review | HOLD |
| 05 — SaaS workspace | Public, non-fork, main SHA pinned; README and scoped MIT notice inspected | Godown inventory says private, but live GitHub says public. Licence covers only original first-party work; hosted multi-user runtime not tested | Integration contract after review | HOLD |
| 06 — Premium Blogger templates | Public fork; parent `hazrat274/Premium-blogger-templates`; fork identical to parent; no root licence found | README marketing text does not grant reuse rights; no unique fork commits | Reference only; blocked on rights | HOLD |
| 07 — Firecrawl | Public fork; parent `firecrawl/firecrawl`; identical to parent; AGPL-3.0 text inspected | Network-service copyleft implications need specialist review; crawler/network behavior not executed | Isolated service only after legal and security review | HOLD |
| 08 — last30days-skill | Public fork; parent `mvanhorn/last30days-skill`; identical to parent; MIT text inspected | Preserve Matt Van Horn copyright and notice; skill prompts, network sources, tool permissions and dependencies not audited | Small adapter only after approval | HOLD |
| 09 — agent-browser | Public fork; parent `vercel-labs/agent-browser`; identical to parent; Apache-2.0 text inspected | Browser automation via native CLI/shell is high impact; require isolation, domain allowlists, permission boundaries and audit logs | Isolated worker only after approval | HOLD |
| 10 — n8n | Public fork; parent `n8n-io/n8n`; identical to parent; `LICENSE.md` and `LICENSE_EE.md` inspected | Sustainable Use terms restrict use to internal business or non-commercial/personal use; Enterprise-designated files and production use require applicable valid Enterprise licensing | Reference only; blocked on commercial terms | HOLD |

### Fork comparison results

All five forks in this batch (06–10) were identical to their observed upstream parent default-branch commit at the time of this audit: `ahead_by=0`, `behind_by=0`. No local-only fork delta was identified. This does not itself grant rights or establish security fitness.

## Review gate ledger

| Gate | Result |
|---|---|
| Live repository identity and main commit | PASS for public candidates; private candidate metadata only |
| Parent and fork-point comparison | PASS for all five public forks |
| Licence text | PARTIAL for scoped first-party/MIT/Apache evidence; BLOCKED for missing licence, AGPL specialist review, private boundary and n8n commercial terms |
| Full file-level provenance / notices / bundled assets | NOT TESTED |
| Dependencies and supply-chain vulnerabilities | NOT TESTED |
| Security, privacy, permissions, network egress and runtime behavior | NOT TESTED |
| Duplicate check against Godown and OS-AI module paths | NOT TESTED |
| Owner approval for reuse or transfer | NOT APPROVED |
| Source-code transfer | NOT PERFORMED |

## Inventory discrepancies and blockers

1. The Godown selected-repositories inventory marks OS-AI and the SaaS workspace as private; live GitHub metadata reports both as public. The batch ledger uses live visibility and preserves the stale inventory discrepancy as evidence.
2. Candidate 06 has no root licence file in the checked root listing. Do not copy its templates or assets based on its README claim.
3. Candidate 07 is AGPL-3.0 and requires a specialist licence/network-service review before adopting it as a hosted service.
4. Candidate 10 uses the Sustainable Use License plus a separate Enterprise license for designated source files. A commercial SaaS use case is not cleared by the fork or by repository ownership.
5. Candidates 08 and 09 have permissive licence texts, but security, dependency, prompt/tool, browser and file-level attribution checks remain incomplete.
6. No candidate has a complete duplicate/destination review or an Owner approval receipt.

## Next safe actions

- Resolve rights and source-file provenance for candidate 06 before any template use.
- Obtain a specialist AGPL assessment for candidate 07 if a network service is still desired.
- Define a narrow, non-executing adapter contract for candidate 08 and an isolated browser-worker threat model for candidate 09.
- Keep candidate 10 out of commercial product scope unless licensing counsel confirms the exact intended use and required Enterprise rights.
- Keep all ten at HOLD until every required gate has evidence and the Owner explicitly approves the exact scope.

## Validation

Run:

```bash
python -m py_compile scripts/validate_godown_batch_preflight.py
python scripts/validate_godown_batch_preflight.py
python -m unittest tests.test_godown_batch_preflight -v
```

The validator rejects a non-ten-item batch, changed candidate ordering, missing fork parent pins, private-source identity leakage, any premature approval, and any transfer/file-copy claim. This preflight does not approve any resource or authorize the existing transfer worker.
