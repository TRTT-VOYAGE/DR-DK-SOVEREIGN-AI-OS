# TRTT Partner Offer Verification Workflow v1

**Project:** DR-TRTT-OPS-001  
**Status:** Offline evidence-intake and validation foundation; no live partner checks or publishing.

## Why this exists

The TRTT Voyage blog repository contains owner-supplied partner registers. Those records are useful starting evidence, but an owner-supplied tracking URL is not proof that a campaign is active, that the destination resolves, that the terms are current, or that a commission is payable. This workflow separates the supplied register from independently reviewed offer evidence.

## Required lifecycle

`intake → pending → verified | rejected | expired`

- Importing a partner record must preserve its supplied URL and attribution; do not rewrite or shorten it.
- `owner_supplied` and `other_public_source` records remain pending. They cannot be marked verified.
- A verified record requires an HTTPS evidence URL, timezone-aware evidence timestamp, reviewer identity, and a source kind of `provider_official` or `affiliate_dashboard`.
- Evidence older than 30 days is rejected as stale. Re-check it and create a fresh evidence record before using it.
- Never infer commission rates, prices, availability, campaign approval, country eligibility, cookie duration, or conversion performance.
- Keep provider terms and destination URLs separate. A public landing page alone may not prove an affiliate campaign is active.

## Offline validation

```bash
python -m unittest tests.test_partner_offer_intake -v
python scripts/partner_offer_intake.py --input examples/partner-offer-evidence.json
python scripts/partner_offer_intake.py --input examples/partner-offer-evidence.json --report dist/partner-offer-review.json
```

The example intake is intentionally empty. The validator makes no network requests and does not resolve redirects or verify provider accounts. A `VALID` result means only that the supplied evidence record meets the local structural policy.

## Promotion to commerce catalogue

Only a separately reviewed `verified` offer may be considered for the commerce catalogue. An editor must then confirm the current destination, target market, eligibility, partner terms, affiliate disclosure, content accuracy, and image rights. Product prices remain omitted unless separately checked with a timestamp and currency.

## Existing TRTT partner data

The TRTT Blog's Travelpayout register contains 43 source entries, with 40 active-catalogue entries and three excluded GigSky entries per the recorded Owner direction. The register itself states that supplied links and campaign status have not been independently verified. Amazon Picks contains six Owner-supplied product entries and explicitly prohibits adding, replacing, or rewriting URLs without Owner approval. Neither source file is modified by this workflow.

## Publishing and distribution gates

This workflow cannot publish to Blogger, send Telegram messages, accept payments, collect analytics, or deploy production changes. Blogger output remains a draft/review artifact. Telegram distribution requires a confirmed live post and explicit Owner approval.
