import unittest
from unittest.mock import patch

from tools.seo_spider import (
    Crawler,
    FetchResponse,
    is_public_address,
    normalize_url,
    parse_html,
    parse_sitemap,
    redact_url,
    validate_url,
)


class FakeFetcher:
    def __init__(self, responses):
        self.responses = responses
        self.calls = []

    def fetch(self, url, allow_root_resource=False):
        self.calls.append((url, allow_root_resource))
        if url not in self.responses:
            raise AssertionError(f"Unexpected fetch: {url}")
        return self.responses[url]


def response(url, status=200, body="", headers=None):
    return FetchResponse(
        url=url,
        status=status,
        headers=headers or {"content-type": "text/html; charset=utf-8"},
        body=body.encode("utf-8"),
        redirects=[],
    )


class UrlPolicyTests(unittest.TestCase):
    def test_normalize_url_removes_fragment_and_dot_segments(self):
        self.assertEqual(
            normalize_url("HTTPS://Example.COM:443/a/../b?lang=bn#section"),
            "https://example.com/b?lang=bn",
        )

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

    def test_public_address_classification(self):
        self.assertTrue(is_public_address("8.8.8.8"))
        self.assertTrue(is_public_address("2606:4700:4700::1111"))
        self.assertFalse(is_public_address("127.0.0.1"))
        self.assertFalse(is_public_address("10.0.0.1"))
        self.assertFalse(is_public_address("169.254.169.254"))
        self.assertFalse(is_public_address("::1"))

    def test_sensitive_query_values_are_redacted(self):
        value = redact_url("https://example.com/TRTTVOYAGE/?token=abc&lang=bn&api_key=xyz")
        self.assertNotIn("abc", value)
        self.assertNotIn("xyz", value)
        self.assertIn("lang=bn", value)
        self.assertIn("[REDACTED]", value)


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
        xml = """<?xml version="1.0"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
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
        crawler = Crawler(
            base, allowed_host="example.com", allowed_prefix="/TRTTVOYAGE/",
            max_pages=2, min_delay=0, fetcher=fetcher, sleeper=lambda _: None,
        )
        result = crawler.run()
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
        crawler = Crawler(
            base, allowed_host="example.com", allowed_prefix="/TRTTVOYAGE/",
            max_pages=10, min_delay=0, fetcher=fetcher, sleeper=lambda _: None,
        )
        result = crawler.run()
        self.assertEqual(len(result["pages"]), 1)
        self.assertIn(private, [item["url"] for item in result["skipped"]])
        self.assertFalse(any(url == private for url, _ in fetcher.calls))


if __name__ == "__main__":
    unittest.main()
