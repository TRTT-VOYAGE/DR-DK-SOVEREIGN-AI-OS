import json
import tempfile
import unittest
from pathlib import Path

from scripts.product_factory import (
    FactoryError, build_product, make_plan, package_product,
    validate_brief, verify_product, _load_brief,
)

BRIEF = {
    "product_name": "Sample Utility",
    "summary": "A small responsive utility for everyday tasks and quick calculations.",
    "product_type": "static_web",
    "audience": "Independent creators",
    "success_metric": "Scaffold passes deterministic verification",
}


class ProductFactoryTests(unittest.TestCase):
    def test_plan_is_governed_and_offline(self):
        plan = make_plan(BRIEF)
        self.assertEqual(plan["product_id"], "sample-utility")
        self.assertFalse(plan["safety"]["network_access"])
        self.assertFalse(plan["safety"]["production_deployment"])

    def test_missing_required_field_rejected(self):
        with self.assertRaises(FactoryError):
            validate_brief({"product_name": "Only a name"})

    def test_unknown_product_type_rejected(self):
        brief = {**BRIEF, "product_type": "mobile_native"}
        with self.assertRaises(FactoryError):
            validate_brief(brief)

    def test_secret_field_rejected(self):
        brief = {**BRIEF, "api_key": "do-not-store"}
        with self.assertRaises(FactoryError):
            validate_brief(brief)

    def test_existing_output_is_never_overwritten(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = build_product(BRIEF, Path(tmp))
            marker = target / "owner.txt"
            marker.write_text("keep", encoding="utf-8")
            with self.assertRaises(FactoryError):
                build_product(BRIEF, Path(tmp))
            self.assertEqual(marker.read_text(encoding="utf-8"), "keep")

    def test_build_verify_and_package(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            product = build_product(BRIEF, root / "builds")
            result = verify_product(product)
            self.assertEqual(result["status"], "VERIFIED")
            archive = package_product(product, root / "dist")
            self.assertTrue(archive.is_file())
            job = json.loads((product / "job.json").read_text(encoding="utf-8"))
            self.assertEqual(job["status"], "PACKAGED")
            self.assertFalse(job["external_actions"]["publish"])

    def test_saas_blueprint_is_not_claimed_as_running_saas(self):
        brief = {**BRIEF, "product_name": "SaaS Starter", "product_type": "saas_blueprint"}
        with tempfile.TemporaryDirectory() as tmp:
            product = build_product(brief, Path(tmp))
            self.assertTrue((product / "docs/SAAS-READINESS.md").is_file())
            result = verify_product(product)
            self.assertEqual(result["decision"], "VERIFIED")

    def test_unknown_brief_fields_are_rejected(self):
        with self.assertRaises(FactoryError):
            validate_brief({**BRIEF, "unexpected": "value"})

    def test_html_content_is_escaped(self):
        brief = {**BRIEF, "product_name": "<script>alert(1)</script>", "audience": "<img src=x>"}
        with tempfile.TemporaryDirectory() as tmp:
            product = build_product(brief, Path(tmp))
            html = (product / "index.html").read_text(encoding="utf-8")
            self.assertNotIn("<script>", html)
            self.assertNotIn("<img", html)
            self.assertIn("&lt;script&gt;", html)


    def test_package_rejects_symbolic_links(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            product = build_product(BRIEF, root / "builds")
            outside = root / "outside.txt"
            outside.write_text("must not enter package", encoding="utf-8")
            link = product / "external.txt"
            try:
                link.symlink_to(outside)
            except (OSError, NotImplementedError):
                self.skipTest("symbolic links are unavailable on this platform")
            with self.assertRaisesRegex(FactoryError, "symbolic links"):
                package_product(product, root / "dist")
            dist = root / "dist"
            self.assertFalse((dist / "sample-utility-0.1.0.zip").exists())
            self.assertFalse(any(path.name.endswith(".tmp") for path in dist.iterdir()))

    def test_version_format_is_enforced(self):
        with self.assertRaises(FactoryError):
            validate_brief({**BRIEF, "version": "latest"})

    def test_brand_must_be_bounded_text(self):
        for brand in (None, 42, "", "x" * 81):
            with self.subTest(brand=brand), self.assertRaises(FactoryError):
                validate_brief({**BRIEF, "brand": brand})

    def test_constraints_reject_non_printable_values(self):
        with self.assertRaises(FactoryError):
            validate_brief({**BRIEF, "constraints": ["safe\x00unsafe"]})

    def test_cli_brief_loader_rejects_duplicate_json_keys(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "brief.json"
            path.write_text('{"product_name":"A","product_name":"B"}', encoding="utf-8")
            with self.assertRaises(FactoryError):
                _load_brief(path)


if __name__ == "__main__":
    unittest.main()
