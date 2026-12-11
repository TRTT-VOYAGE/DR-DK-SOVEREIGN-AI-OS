# bKash — 2027 Marketplace Candidate

**Status:** HOLD / reference snapshot only  
**Role:** Bangladesh payment-gateway integration candidate  
**Production status:** NOT TESTED — NOT APPROVED

## Source and provenance

- Original upstream: [Shipu/bkash](https://github.com/Shipu/bkash)
- TRTT fork: [TRTT-VOYAGE/bkash](https://github.com/TRTT-VOYAGE/bkash)
- Preserved OS-AI snapshot: [integrations/payment-adapters/bkash-upstream-snapshot](../../../integrations/payment-adapters/bkash-upstream-snapshot/)
- Godown intake PR: [#70](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/70)
- OS-AI snapshot intake PR: [#540](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/540)
- Upstream source commit: `f534abfc8d2762e6294e77b09817f331e1df8e46`
- License: MIT; preserve upstream copyright and license notices.

## Review gates

| Gate | Status |
|---|---|
| Source snapshot provenance | RECORDED |
| Snapshot blob parity | 42/42 VERIFIED at intake |
| License attribution | RECORDED; legal review still required |
| Static issue review | FINDINGS F-01 to F-04 recorded |
| PHP lint / Composer validation | NOT TESTED |
| Dependency/security audit | NOT TESTED |
| Current official bKash API compatibility | NOT TESTED |
| Sandbox payment and callback tests | NOT TESTED |
| Merchant authorization / commercial terms | NOT VERIFIED |
| Production readiness | BLOCKED |

## Known review items

- F-01: potential manager/API method mismatch in the B2C payment path.
- F-02: Laravel service-provider alias mapping requires verification.
- F-03: legacy PHP/dependency constraints need compatibility and security review.
- F-04: configured API version/endpoints and current official API behaviour need verification.

## 2027 website presentation

This entry may be presented as **“bKash integration candidate — under technical review”**. Do not display it as a live payment method, approved merchant integration, or available checkout until all technical, legal, security, sandbox, and merchant-authorization gates pass.

The upstream snapshot remains unchanged. Any fixes must be made in a separately maintained adapter with tests and attribution.
