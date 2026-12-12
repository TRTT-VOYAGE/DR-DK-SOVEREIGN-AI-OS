import unittest
from urllib.parse import parse_qs, urlsplit
from unittest.mock import patch

from tools.seo_spider import Crawler, FetchError, FetchResponse, SafeFetcher, is_public_address, normalize_url, parse_html, parse_sitemap, redact_url, render_markdown_report, validate_url


class FakeFetcher:
    def __init__(self, responses):
        self.responses, self.calls = responses, []

    def fetch(self, url, allow_root_resource=False):
        self.calls.append((url, allow_root_resource))
        if url not in self.responses:
            raise AssertionError(f"Unexpected fetch: {url}")
        return self.responses[url]


def response(url, status=200, body="", headers=None):
    return FetchResponse(url, status, headers or {"content-type": "text/html; charset=utf-8"}, body.encode("utf-8"), [])


class UrlPolicyTests(unittest.TestCase):
    def test_normalize_url_removes_fragment_and_dot_segments(self):
        self.assertEqual(normalize_url("HTTPS://Example.COM:443/a/../b?lang=bn"), "https://example.com/b?lang=bn")

    def test_rejects_non_http_scheme(self):
        with self.assertRaises(ValueError):
            validate_url("file:///etc/passwd", "example.com", "/TRTTVOYAGE/")

    def test_rejects_embedded_credentials(self):
        with self.assertRaises(ValueError):
            validate_url("https://user:pass@example.com/TRTTVOYAGE/", "example.com", "/TRTTVOYAGE/")

    def test_rejects_unexpected_port(self):
        with self.assertRaises(ValueError):
            validate_url("https://example.com:8443/TRTTVOYAGE/", "example.com", "/TRTTVOYAGE/")

    def test_rejects_path_outside_allow_prefix(self):
        with self.assertRaises(ValueError):
            validate_url("https://example.com/private/", "example.com", "/TRTTVOYAGE/")

    def test_rejects_encoded_path_traversal(self):
        with self.assertRaises(ValueError):
            validate_url("https://example.com/TRTTVOYAGE/%2e%2e/private/", "example.com", "/TRTTVOYAGE/")

    def test_root_resource_exception_only_allows_robots_and_sitemap(self):
        with self.assertRaises(ValueError):
            validate_url("https://example.com/private/other.xml", "example.com", "/TRTTVOYAGE/", allow_root_resource=True)

    def test_public_address_classification(self):
        self.assertTrue(is_public_address("8.8.8.8"))
        self.assertTrue(is_public_address("2606:4700:4700::1111"))
        self.assertFalse(is_public_address("127.0.0.1"))
        self.assertFalse(is_public_address("10.0.0.1"))
        self.assertFalse(is_public_address("169.254.169.254"))
        self.assertFalse(is_public_address("::1"))

    def test_mixed_public_and_private_dns_answers_fail_closed(self):
        records = [
            (None, None, None, None, ("8.8.8.8", 443)),
            (None, None, None, None, ("10.0.0.2", 443)),
        ]
        fetcher = SafeFetcher("example.com", "/TRTTVOYAGE/", resolver=lambda *a, **k: records)
        with patch("tools.seo_spider.socket.create_connection") as connect:
            with self.assertRaises(FetchError):
                fetcher.fetch("https://example.com/TRTTVOYAGE/")
            connect.assert_not_called()

    def test_redirect_to_external_host_is_rejected(self):
        fetcher = SafeFetcher("example.com", "/TRTTVOYAGE/", resolver=lambda *a, **k: [])
        fake = FetchResponse("https://example.com/TRTTVOYAGE/", 302, {"location": "https://outside.example/"}, b"", [])
        with patch.object(fetcher, "_once", return_value=fake):
            with self.assertRaises(ValueError):
                fetcher.fetch("https://example.com/TRTTVOYAGE/")

    def test_redirect_outside_path_prefix_is_rejected(self):
        fetcher = SafeFetcher("example.com", "/TRTTVOYAGE/", resolver=lambda *a, **k: [])
        fake = FetchResponse("https://example.com/TRTTVOYAGE/", 302, {"location": "/private/"}, b"", [])
        with patch.object(fetcher, "_once", return_value=fake):
            with self.assertRaises(ValueError):
                fetcher.fetch("https://example.com/TRTTVOYAGE/")

    def test_redirect_loop_is_rejected(self):
        fetcher = SafeFetcher("example.com", "/TRTTVOYAGE/", resolver=lambda *a, **k: [])
        fake = FetchResponse("https://example.com/TRTTVOYAGE/", 302, {"location": "/TRTTVOYAGE/"}, b"", [])
        with patch.object(fetcher, "_once", return_value=fake):
            with self.assertRaises(FetchError):
                fetcher.fetch("https://example.com/TRTTVOYAGE/")

    def test_response_body_cap_is_enforced(self):
        class FakeResponse:
            status = 200
            def read(self, size):
                return b"x" * size
            def getheaders(self):
                return [("Content-Type", "text/html")]

        class FakeConnection:
            def __init__(self, *args):
                pass
            def request(self, method, path, headers):
                self.method = method
            def getresponse(self):
                return FakeResponse()
            def close(self):
                pass

        fetcher = SafeFetcher("example.com", "/TRTTVOYAGE/", max_bytes=3, resolver=lambda *a, **k: [
            (None, None, None, None, ("8.8.8.8", 443))
        ])
        with patch("tools.seo_spider._PinnedHTTPS", FakeConnection):
            with self.assertRaises(FetchError):
                fetcher.fetch("https://example.com/TRTTVOYAGE/")


class HtmlAndSitemapTests(unittest.TestCase):
    def test_extracts_core_html_metadata_and_links(self):
        data = parse_html(
            '<html lang="en"><head><title>Voyage Home</title>'
            '<meta name="description" content="A public hub">'
            '<link rel="canonical" href="https://example.com/TRTTVOYAGE/">'
            '<meta name="robots" content="index,follow"></head><body>'
            '<h1>Welcome</h1><a href="/TRTTVOYAGE/about/">About</a>'
            '<a href="https://outside.example/">Outside</a>'
            '<img src="logo.png" alt="TRTT Voyage">'
            '<script type="application/ld+json">{"@type":"WebSite"}</script>'
            '</body></html>'
        )
        self.assertEqual(data["title"], "Voyage Home")
        self.assertEqual(data["description"], "A public hub")
        self.assertEqual(data["lang"], "en")
        self.assertEqual(data["canonical"], "https://example.com/TRTTVOYAGE/")
        self.assertEqual(data["robots"], "index,follow")
        self.assertEqual(data["h1"], ["Welcome"])
        self.assertEqual(data["links"], ["/TRTTVOYAGE/about/", "https://outside.example/"])
        self.assertEqual(data["images"], [{"src": "logo.png", "alt": "TRTT Voyage"}])
        self.assertEqual(data["json_ld_count"], 1)

    def test_sitemap_filters_host_and_path_scope(self):
        xml = """<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <url><loc>https://example.com/TRTTVOYAGE/</loc></url>
          <url><loc>https://example.com/private/</loc></url>
          <url><loc>https://outside.example/TRTTVOYAGE/</loc></url>
        </urlset>"""
        result = parse_sitemap(xml, "example.com", "/TRTTVOYAGE/")
        self.assertEqual(result["urls"], ["https://example.com/TRTTVOYAGE/"])
        self.assertEqual(result["skipped"], 2)

    def test_sitemap_index_is_identified(self):
        xml = """<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <sitemap><loc>https://example.com/TRTTVOYAGE/sitemap-pages.xml</loc></sitemap>
        </sitemapindex>"""
        result = parse_sitemap(xml, "example.com", "/TRTTVOYAGE/")
        self.assertEqual(result["sitemaps"], ["https://example.com/TRTTVOYAGE/sitemap-pages.xml"])

    def test_sensitive_query_values_are_redacted(self):
        value = redact_url("https://example.com/TRTTVOYAGE/?token=abc&lang=bn&api_key=xyz")
        self.assertNotIn("abc", value)
        self.assertNotIn("xyz", value)
        query = parse_qs(urlsplit(value).query)
        self.assertEqual(query["token"], ["[REDACTED]"])
        self.assertEqual(query["api_key"], ["[REDACTED]"])
        self.assertEqual(query["lang"], ["bn"])

    def test_sitemap_rejects_dtd_and_entity_declarations(self):
        with self.assertRaises(ValueError):
            parse_sitemap("<!DOCTYPE urlset [<!ENTITY x SYSTEM 'file:///etc/passwd'>]><urlset>&x;</urlset>", "example.com", "/TRTTVOYAGE/")


class CrawlerTests(unittest.TestCase):
    def test_crawler_stays_within_host_prefix_and_page_limit(self):
        base = "https://example.com/TRTTVOYAGE/"
        about = "https://example.com/TRTTVOYAGE/about/"
        fetcher = FakeFetcher({
            "https://example.com/robots.txt": response("https://example.com/robots.txt", 404, ""),
            "https://example.com/sitemap.xml": response("https://example.com/sitemap.xml", 404, ""),
            base: response(base, 200,
                '<html lang="en"><head><title>Home</title></head><body>'
                '<a href="/TRTTVOYAGE/about/">About</a>'
                '<a href="/other/">Out of scope</a>'
                '<a href="https://outside.example/">External</a></body></html>'),
            about: response(about, 200, "<html><head><title>About</title></head></html>"),
        })
        result = Crawler(base, "example.com", "/TRTTVOYAGE/", max_pages=2, min_delay=0,
                         fetcher=fetcher, sleeper=lambda _: None).run()
        self.assertEqual([page["url"] for page in result["pages"]], [base, about])
        self.assertEqual(result["limits"]["max_pages"], 2)
        self.assertFalse(any("outside.example" in url for url, _ in fetcher.calls))
        self.assertFalse(any("/other/" in url for url, _ in fetcher.calls))

    def test_crawler_obeys_robots_disallow(self):
        base = "https://example.com/TRTTVOYAGE/"
        private = "https://example.com/TRTTVOYAGE/private/"
        robots = "User-agent: *\nDisallow: /TRTTVOYAGE/private/"
        fetcher = FakeFetcher({
            "https://example.com/robots.txt": response("https://example.com/robots.txt", 200, robots, {"content-type": "text/plain"}),
            "https://example.com/sitemap.xml": response("https://example.com/sitemap.xml", 404, ""),
            base: response(base, 200, '<a href="/TRTTVOYAGE/private/">Private</a>'),
        })
        result = Crawler(base, "example.com", "/TRTTVOYAGE/", max_pages=10, min_delay=0,
                         fetcher=fetcher, sleeper=lambda _: None).run()
        self.assertEqual(len(result["pages"]), 1)
        self.assertIn(private, [item["url"] for item in result["skipped"]])
        self.assertFalse(any(url == private for url, _ in fetcher.calls))


    def test_crawler_fails_closed_when_robots_is_unavailable(self):
        base = "https://example.com/TRTTVOYAGE/"
        fetcher = FakeFetcher({"https://example.com/robots.txt": response("https://example.com/robots.txt", 503, "")})
        result = Crawler(base, "example.com", "/TRTTVOYAGE/", max_pages=5, min_delay=0,
                         fetcher=fetcher, sleeper=lambda _: None).run()
        self.assertEqual(result["crawl_status"], "BLOCKED")
        self.assertEqual(result["pages_crawled"], 0)
        self.assertEqual(len(fetcher.calls), 1)

    def test_crawler_rejects_page_budget_above_blueprint_limit(self):
        with self.assertRaises(ValueError):
            Crawler("https://example.com/TRTTVOYAGE/", "example.com", max_pages=101)

    def test_markdown_report_contains_scope_and_crawl_status(self):
        report = render_markdown_report({
            "scan_id": "fixture", "target": {"start_url": "https://example.com/TRTTVOYAGE/", "host": "example.com", "path_prefix": "/TRTTVOYAGE/"},
            "started_at": "2026-12-10T00:00:00+00:00", "finished_at": "2026-12-10T00:00:01+00:00",
            "crawl_status": "COMPLETED", "robots_status": "FETCHED", "pages_crawled": 1,
            "limits": {"max_pages": 1}, "pages": [{"url": "https://example.com/TRTTVOYAGE/", "http_status": 200, "title": "Home", "lang": "en", "h1": ["Home"]}], "skipped": [],
        })
        self.assertIn("COMPLETED", report)
        self.assertIn("Home", report)
        self.assertIn("Read-only", report)


if __name__ == "__main__":
    unittest.main()
