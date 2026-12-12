# bKash PHP Client — Godown → OS-AI Candidate Review

- Review date: 2026-12-11
- Candidate: `TRTT-VOYAGE/bkash`
- Upstream: `Shipu/bkash`
- OS-AI destination: preserved upstream snapshot at `integrations/payment-adapters/bkash-upstream-snapshot/` plus this decision record
- Intake authorization: Owner comment on [Godown PR #70](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/70#issuecomment-7635919692): “done. এবার Ai-Os এ নিবার ব্যবস্থা করো”
- Decision: **IN REVIEW / HOLD**
- Source snapshot transfer to OS-AI: **COPIED AS AN UNMODIFIED REFERENCE SNAPSHOT**
- Runtime integration: **DISABLED**
- Product/revenue status: **HYPOTHESIS ONLY**

## 1. Purpose and bounded scope

Register the Owner-directed bKash candidate in the DR-DK SOVEREIGN AI OS governance plane and define the next review gates.

This promotion includes an unmodified, provenance-labelled copy of the third-party source snapshot for inspection only. It is not a product implementation, source modification, or production approval. The canonical intake snapshot remains preserved in Godown. The 30-resource catalog and its count are unchanged; this bKash candidate is tracked separately and is not represented as one of those 30 entries.

## 2. Source identity and preservation evidence

| Field | Verified value |
|---|---|
| TRTT fork | [TRTT-VOYAGE/bkash](https://github.com/TRTT-VOYAGE/bkash) |
| TRTT fork repository ID | `1493168801` |
| Fork relationship | `fork=true` |
| Upstream parent | [Shipu/bkash](https://github.com/Shipu/bkash) |
| Upstream repository ID | `198359987` |
| Captured source branch | `master` |
| Captured source HEAD | `f534abfc8d2762e6294e77b09817f331e1df8e46` |
| Upstream package | `shipu/bkash` |
| Upstream license file | MIT; copyright © 2019 Shipu Ahamed |
| Godown reference intake | [PR #69](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/69), merged |
| Godown source snapshot | [PR #70](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/70), merged |
| Godown merge commit | `38c20badb70ab3f4dd64e4da7b6e5efbab34fb01` |
| Godown snapshot path | `modules/forked/bkash-source/` |
| Snapshot integrity | 41/41 source paths and blob SHAs matched the captured fork tree at intake |

The Godown snapshot preserves the upstream README and MIT LICENSE. It does not reproduce the original upstream Git history, tags, issues, releases, or later upstream changes. The upstream fork has not been modified by this intake.

## 3. Capability and product hypothesis

The source describes a PHP/Laravel client for the bKash Payment Gateway API. It may provide a reference for a Bangladesh-focused payment adapter in a future TRTT merchant, ERP/CRM, invoicing, or checkout workflow.

This is not evidence of:
- current bKash API compatibility;
- merchant account or payout authorization;
- a commercial partnership with Shipu Ahamed or bKash;
- market demand, customer adoption, or revenue;
- production readiness.

A generic payment wrapper alone is not a defensible product proposition. Any future product scope must identify a real merchant workflow and prove its value separately.

## 4. Preliminary technical findings

The Godown static review records the following:

- **F-01 — likely runtime defect:** `src/Managers/Payment.php` calls `PayoutApi::cancel()` from the B2C wrapper, while the corresponding API class defines `b2cPayment()`. Not executed.
- **F-02 — suspected Laravel binding/alias defect:** the Checkout class alias appears to map to the Tokenized binding. Laravel container behavior has not been tested.
- **F-03 — dependency/runtime age:** package metadata declares PHP `>=5.6`, `nahid/apiz` `4.*`, and `minimum-stability: dev`. Current dependency health and advisories are not checked.
- **F-04 — API compatibility:** configuration defaults to API version `v1.2.0-beta`; current official endpoint, token, callback, refund and payout compatibility is not verified.

Positive static observations in the preliminary review: API base URLs use HTTPS, credentials are read from environment configuration, sandbox defaults to true, and the upstream MIT notice is retained.

See the [Godown technical review](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/blob/main/modules/forked/BKASH-TECHNICAL-REVIEW.md) and [migration/provenance record](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/blob/main/modules/forked/bkash-MIGRATION-RECORD.md).

## 5. Gate status

| Gate | Status | Evidence / remaining work |
|---|---|---|
| Source identity and fork parent | PASS | Live GitHub metadata confirms fork and parent |
| Captured source commit and tree | PASS | Exact source HEAD and 41/41 path/blob comparison recorded |
| MIT notice preservation | PASS | Upstream LICENSE and copyright retained in Godown snapshot |
| Full rights / third-party asset review | NOT TESTED | Review complete tree, notices, embedded assets and license scope before reuse |
| Dependency / SBOM / advisory review | NOT TESTED | Composer validation, dependency resolution and security audit not run |
| Static code review | PARTIAL | F-01 to F-04 documented; not a full audit |
| PHP syntax and automated tests | NOT TESTED | PHP lint, unit and integration tests not run |
| Current official bKash API compatibility | NOT TESTED | Requires current official docs and authorized sandbox verification |
| Duplicate/product-value review | NOT TESTED | Exact OS-AI bKash destination was absent at intake; broader product overlap and demand remain unverified |
| Owner approval for implementation/runtime reuse | NOT GRANTED | Owner direction authorizes preserving the upstream snapshot in OS-AI, not modifying, deploying, or processing payments with it |
| OS-AI source snapshot transfer | PASS | 42 preserved text files copied; exact blob SHA values match the Godown snapshot |
| Production readiness | BLOCKED | All required release gates remain incomplete |

## 6. Bounded next-step plan

1. **Rights and provenance:** preserve Shipu Ahamed attribution and MIT notice; inspect all 41 files, embedded assets and any additional notices before adapting any material.
2. **Dependency/security:** install and audit dependencies in an isolated environment; record exact resolved versions and advisories. Do not put credentials in the repository or chat.
3. **Defect reproduction:** create focused tests for F-01 and F-02 in a TRTT-owned adaptation, without editing the Godown snapshot or upstream fork.
4. **Official API validation:** compare endpoints, payloads, token lifecycle, callbacks, refunds and payout permissions with current official bKash documentation; use only an authorized sandbox merchant account.
5. **Product fit:** define the merchant workflow, target user, fee/reconciliation model, privacy obligations and acceptance criteria. Validate demand independently; do not forecast revenue from repository popularity.
6. **Separate Owner gate:** present a new bounded implementation proposal and obtain explicit approval before code adoption or runtime integration.

Any implementation should be a TRTT-owned adapter in the correct product repository, on a feature branch with tests and a PR. Keep the third-party snapshot immutable and separate. Never process live payments until the relevant legal, security, API, merchant and operational gates pass.

## 7. Truth statement

**OS-AI candidate record: CREATED by this PR.**  
**Third-party source snapshot copied into OS-AI: YES, unmodified and read-only by policy.**  
**Payment integration implemented or enabled: NO.**  
**Tests/security/API validation: NOT TESTED.**  
**Production use: BLOCKED.**

This record follows the T-4 Godown → OS-AI promotion boundary: OS-AI records a scoped decision and plan; code modification, runtime adoption and implementation remain separately gated.
