import unittest
from datetime import datetime, timezone, timedelta
from scripts.partner_offer_intake import IntakeError, validate_intake, validate_offer, build_report

NOW = datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc)
BASE = {
    "offer_id": "sample-partner-offer",
    "partner_name": "Sample Partner",
    "category": "Flights",
    "destination_url": "https://partner.example/track",
    "source_kind": "provider_official",
    "evidence_url": "https://partner.example/terms",
    "evidence_checked_at": "2026-11-28T11:00:00Z",
    "reviewed_by": "TRTT reviewer",
    "verification_status": "verified",
    "terms_url": "https://partner.example/terms",
    "notes": "Test fixture only; not a real offer."
}


class PartnerOfferIntakeTests(unittest.TestCase):
    def test_verified_provider_evidence_passes(self):
        self.assertEqual(validate_offer(BASE, now=NOW)["verification_status"], "verified")

    def test_owner_supplied_link_cannot_be_verified(self):
        with self.assertRaises(IntakeError):
            validate_offer({**BASE, "source_kind": "owner_supplied"}, now=NOW)

    def test_verified_offer_requires_evidence(self):
        with self.assertRaises(IntakeError):
            validate_offer({**BASE, "evidence_url": None}, now=NOW)

    def test_stale_evidence_rejected(self):
        old = (NOW - timedelta(days=31)).isoformat()
        with self.assertRaises(IntakeError):
            validate_offer({**BASE, "evidence_checked_at": old}, now=NOW)

    def test_future_evidence_rejected(self):
        future = (NOW + timedelta(days=1)).isoformat()
        with self.assertRaises(IntakeError):
            validate_offer({**BASE, "evidence_checked_at": future}, now=NOW)

    def test_non_https_url_rejected(self):
        with self.assertRaises(IntakeError):
            validate_offer({**BASE, "destination_url": "http://partner.example"}, now=NOW)

    def test_duplicate_ids_rejected(self):
        with self.assertRaises(IntakeError):
            validate_intake({"schema_version": 1, "offers": [BASE, BASE]}, now=NOW)

    def test_owner_supplied_pending_record_is_valid(self):
        pending = {key: value for key, value in BASE.items() if key not in {"evidence_url", "evidence_checked_at", "reviewed_by", "terms_url"}}
        pending["source_kind"] = "owner_supplied"
        pending["verification_status"] = "pending"
        self.assertEqual(len(validate_intake({"schema_version": 1, "offers": [pending]}, now=NOW)), 1)

    def test_report_never_enables_publishing(self):
        report = build_report([BASE])
        self.assertFalse(report["publishing_enabled"])
        self.assertEqual(report["eligible_for_commerce_catalogue"], 1)


if __name__ == "__main__":
    unittest.main()
