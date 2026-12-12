#!/usr/bin/env python3
"""Offline validation for evidence-backed partner offer intake."""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlparse

FIELDS = {
    "offer_id", "partner_name", "category", "destination_url", "source_kind",
    "evidence_url", "evidence_checked_at", "reviewed_by", "verification_status",
    "terms_url", "notes",
}
SOURCE_KINDS = {"owner_supplied", "provider_official", "affiliate_dashboard", "other_public_source"}
STATUSES = {"pending", "verified", "rejected", "expired"}


class IntakeError(ValueError):
    pass


def https_url(value: object, field: str, optional: bool = True) -> None:
    if value is None and optional:
        return
    if not isinstance(value, str):
        raise IntakeError(f"{field} must be an HTTPS URL")
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.netloc:
        raise IntakeError(f"{field} must be an HTTPS URL")


def parse_timestamp(value: object, field: str) -> datetime:
    if not isinstance(value, str) or not value.strip():
        raise IntakeError(f"{field} is required")
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as exc:
        raise IntakeError(f"{field} must be ISO-8601") from exc
    if parsed.tzinfo is None:
        raise IntakeError(f"{field} must include a timezone")
    return parsed.astimezone(timezone.utc)


def validate_offer(offer: dict, now: datetime | None = None, max_age_days: int = 30) -> dict:
    if not isinstance(offer, dict):
        raise IntakeError("Each offer must be an object")
    unknown = sorted(set(offer) - FIELDS)
    if unknown:
        raise IntakeError("Unknown fields: " + ", ".join(unknown))
    required = ("offer_id", "partner_name", "category", "destination_url", "source_kind", "verification_status")
    missing = [key for key in required if not isinstance(offer.get(key), str) or not offer[key].strip()]
    if missing:
        raise IntakeError("Missing required fields: " + ", ".join(missing))
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,79}", offer["offer_id"]):
        raise IntakeError("Invalid offer_id")
    for key, limit in (("partner_name", 100), ("category", 80)):
        if len(offer[key]) > limit:
            raise IntakeError(f"{key} exceeds length limit")
    if offer["source_kind"] not in SOURCE_KINDS or offer["verification_status"] not in STATUSES:
        raise IntakeError("Unsupported source_kind or verification_status")
    https_url(offer["destination_url"], "destination_url", optional=False)
    https_url(offer.get("evidence_url"), "evidence_url")
    https_url(offer.get("terms_url"), "terms_url")

    status = offer["verification_status"]
    source = offer["source_kind"]
    if status == "verified":
        if source not in {"provider_official", "affiliate_dashboard"}:
            raise IntakeError("Owner-supplied or generic public-source records cannot be marked verified")
        https_url(offer.get("evidence_url"), "evidence_url", optional=False)
        checked = parse_timestamp(offer.get("evidence_checked_at"), "evidence_checked_at")
        reviewer = offer.get("reviewed_by")
        if not isinstance(reviewer, str) or not reviewer.strip():
            raise IntakeError("reviewed_by is required for verified offers")
        current = now or datetime.now(timezone.utc)
        if current.tzinfo is None:
            raise IntakeError("now must be timezone-aware")
        if checked > current.astimezone(timezone.utc):
            raise IntakeError("evidence_checked_at cannot be in the future")
        if checked < current.astimezone(timezone.utc) - timedelta(days=max_age_days):
            raise IntakeError("Verified evidence is stale; mark the offer expired and re-check")
    elif offer.get("evidence_checked_at") is not None:
        parse_timestamp(offer["evidence_checked_at"], "evidence_checked_at")
    return offer


def validate_intake(payload: dict, now: datetime | None = None, max_age_days: int = 30) -> list[dict]:
    if not isinstance(payload, dict) or set(payload) != {"schema_version", "offers"}:
        raise IntakeError("Intake must contain only schema_version and offers")
    if payload["schema_version"] != 1 or not isinstance(payload["offers"], list):
        raise IntakeError("Unsupported schema_version or offers must be an array")
    offers = [validate_offer(item, now=now, max_age_days=max_age_days) for item in payload["offers"]]
    ids = [item["offer_id"] for item in offers]
    if len(ids) != len(set(ids)):
        raise IntakeError("Duplicate offer_id")
    return offers


def build_report(offers: list[dict]) -> dict:
    counts = {status: sum(1 for item in offers if item["verification_status"] == status) for status in sorted(STATUSES)}
    return {
        "decision": "VALID",
        "total_offers": len(offers),
        "status_counts": counts,
        "eligible_for_commerce_catalogue": counts["verified"],
        "publishing_enabled": False,
        "network_checks_performed": False,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args(argv)
    try:
        payload = json.loads(args.input.read_text(encoding="utf-8"))
        offers = validate_intake(payload)
        report = build_report(offers)
        output = json.dumps(report, indent=2) + "\n"
        if args.report:
            if args.report.exists():
                raise IntakeError("Refusing to overwrite " + str(args.report))
            args.report.parent.mkdir(parents=True, exist_ok=True)
            args.report.write_text(output, encoding="utf-8")
        print(output, end="")
        return 0
    except (OSError, json.JSONDecodeError, IntakeError) as exc:
        print(json.dumps({"decision": "REJECTED", "reason": str(exc)}, indent=2))
        return 2


if __name__ == "__main__":
    sys.exit(main())
