# DR-DK Commerce & Distribution Readiness v1

**Project:** DR-TRTT-OPS-001  
**Status:** Local catalogue and static product-page foundation; no live commerce integrations.

## Scope

This stage prepares a controlled catalogue and product-page package for TRTT Voyage. It does not activate payments, subscriptions, checkout, tax calculation, fulfilment, live Blogger publishing or Telegram distribution.

## Catalogue lifecycle

`draft → review → approved → retired`

Only approved products are eligible for static page generation. Every item requires a stable ID, summary, type, HTTPS destination and last-verification timestamp. Prices are optional; when present they require a currency code and price-check timestamp. The page labels a listed price as indicative and tells readers to confirm with the provider.

Affiliate products require a visible disclosure field. Outbound links use HTTPS and safe link attributes. No product ratings, prices, availability or partner terms are invented by the generator.

## Local validation

```bash
python -m unittest tests.test_commerce_catalog -v
python scripts/commerce_catalog.py --catalog examples/commerce-catalog.json
python scripts/commerce_catalog.py --catalog examples/commerce-catalog.json --out dist/commerce
```

The example catalogue is intentionally empty. Add only offers whose destination, price, eligibility, legal terms and disclosure have been verified. Existing output pages are never overwritten.

## Draft-first distribution package

Generated HTML is a local review artifact. Before Blogger use, an editor must review the product copy, image rights, affiliate disclosure, provider destination, pricing timestamp, privacy/cookie implications and accessibility. Publishing remains a separate approved action. Telegram must only receive a confirmed live URL after owner approval.

## Support and analytics

Recommended support content: product scope, compatibility, delivery method, refund/return contact, provider support link, update policy and accessibility contact. Do not promise refunds or warranties on behalf of third-party providers.

Suggested analytics event names: `product_view`, `provider_outbound_click`, `support_link_click`, `catalog_filter`. Events must be privacy-reviewed; do not send names, email addresses, payment details or other personal data as event properties. Analytics installation is not enabled by this repository change.

## Commercial and legal gates

Before accepting payment or launching a paid product, obtain appropriate legal/tax review for target markets, clarify seller-of-record, consumer rights, VAT/tax, refund rules, privacy, cookie consent, terms, support and payment-provider responsibilities. No payment processor or billing integration is included here.
