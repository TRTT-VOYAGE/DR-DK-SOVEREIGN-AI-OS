#!/usr/bin/env python3
"""Offline commerce catalogue validation and static product-page generation."""
from __future__ import annotations
import argparse
import html
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

KINDS = {"digital_download", "software", "affiliate_offer", "service", "editorial_guide"}
STATUSES = {"draft", "review", "approved", "retired"}
FIELDS = {"product_id", "title", "summary", "product_type", "status", "destination_url",
          "price", "currency", "price_checked_at", "last_verified", "affiliate",
          "disclosure", "support_url", "terms_url"}


class CatalogError(ValueError):
    pass


def validate_product(item: dict) -> dict:
    if not isinstance(item, dict):
        raise CatalogError("Each catalogue entry must be an object")
    unknown = sorted(set(item) - FIELDS)
    if unknown:
        raise CatalogError("Unknown fields: " + ", ".join(unknown))
    required = ("product_id", "title", "summary", "product_type", "status", "destination_url", "last_verified")
    missing = [key for key in required if not isinstance(item.get(key), str) or not item[key].strip()]
    if missing:
        raise CatalogError("Missing required fields: " + ", ".join(missing))
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,59}", item["product_id"]):
        raise CatalogError("Invalid product_id")
    if len(item["title"]) > 100 or len(item["summary"]) > 500:
        raise CatalogError("Title or summary exceeds length limit")
    if item["product_type"] not in KINDS or item["status"] not in STATUSES:
        raise CatalogError("Unsupported product_type or status")
    for key in ("destination_url", "support_url", "terms_url"):
        value = item.get(key)
        if value is not None and (not isinstance(value, str) or urlparse(value).scheme != "https" or not urlparse(value).netloc):
            raise CatalogError(key + " must be a valid HTTPS URL")
    affiliate = item.get("affiliate", False)
    if not isinstance(affiliate, bool):
        raise CatalogError("affiliate must be boolean")
    if affiliate and (not isinstance(item.get("disclosure"), str) or len(item["disclosure"].strip()) < 20):
        raise CatalogError("Affiliate products require a clear disclosure of at least 20 characters")
    price = item.get("price")
    if price is not None:
        if isinstance(price, bool) or not isinstance(price, (int, float)) or price < 0:
            raise CatalogError("price must be a non-negative number or null")
        if not re.fullmatch(r"[A-Z]{3}", str(item.get("currency", ""))):
            raise CatalogError("A valid ISO currency code is required when price is set")
        if not isinstance(item.get("price_checked_at"), str) or not item["price_checked_at"].strip():
            raise CatalogError("price_checked_at is required when price is set")
    return item


def validate_catalog(catalog: dict) -> list[dict]:
    if not isinstance(catalog, dict) or set(catalog) != {"catalog_version", "products"}:
        raise CatalogError("Catalogue must contain only catalog_version and products")
    products = catalog["products"]
    if not isinstance(products, list):
        raise CatalogError("products must be an array")
    checked = [validate_product(x) for x in products]
    ids = [x["product_id"] for x in checked]
    if len(ids) != len(set(ids)):
        raise CatalogError("Duplicate product_id")
    return checked


def render_product(item: dict) -> str:
    item = validate_product(item)
    title = html.escape(item["title"])
    summary = html.escape(item["summary"])
    url = html.escape(item["destination_url"], quote=True)
    disclosure = html.escape(item.get("disclosure", ""))
    price = "Price not listed — check the provider for current terms."
    if item.get("price") is not None:
        price = f"Indicative price: {item['price']} {html.escape(item['currency'])}. Checked: {html.escape(item['price_checked_at'])}. Confirm current price with provider."
    affiliate = f'<p class="disclosure">{disclosure}</p>' if item.get("affiliate") else ""
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} | TRTT Voyage</title><meta name="description" content="{summary}">
<style>:root{{font-family:system-ui,sans-serif;color:#fff;background:#11152D}}main{{max-width:760px;margin:10vh auto;padding:2rem}}h1{{color:#D6A542}}a{{color:#E98BAF}}.disclosure{{border-left:3px solid #D6A542;padding:.7rem}}</style></head>
<body><main><p>TRTT Voyage</p><h1>{title}</h1><p>{summary}</p><p>{html.escape(price)}</p>{affiliate}
<p><a rel="noopener noreferrer sponsored" href="{url}">View provider details</a></p>
<p><small>Check provider availability, current pricing, eligibility and terms before purchase. TRTT Voyage does not process payment on this page.</small></p>
</main></body></html>"""


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", type=Path, required=True)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args(argv)
    try:
        catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
        products = validate_catalog(catalog)
        approved = [x for x in products if x["status"] == "approved"]
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            for item in approved:
                target = args.out / (item["product_id"] + ".html")
                if target.exists():
                    raise CatalogError("Refusing to overwrite " + str(target))
                target.write_text(render_product(item), encoding="utf-8")
        print(json.dumps({"decision": "VALID", "products": len(products), "approved_pages": len(approved),
                          "generated_at": datetime.now(timezone.utc).isoformat(),
                          "payments_enabled": False, "publishing_enabled": False}, indent=2))
    except (OSError, json.JSONDecodeError, CatalogError) as exc:
        print(json.dumps({"decision": "REJECTED", "reason": str(exc)}, indent=2))
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
