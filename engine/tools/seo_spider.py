"""Bounded, read-only SEO discovery crawler. Python standard library only."""
from __future__ import annotations

import http.client
import ipaddress
import json
import re
import socket
import ssl
import time
import uuid
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import parse_qsl, unquote, urlencode, urljoin, urlsplit, urlunsplit
from urllib.robotparser import RobotFileParser

TOOL_VERSION = "0.1.0"
USER_AGENT = "TRTTVoyageSEOSpider/0.1 (+read-only)"
MAX_PAGES = 100
MAX_BYTES = 2 * 1024 * 1024
TIMEOUT = 15
MIN_DELAY = 1.0
MAX_REDIRECTS = 5
REDIRECTS = {301, 302, 303, 307, 308}
SENSITIVE_KEYS = {"token", "access_token", "refresh_token", "api_key", "apikey", "key", "secret", "password", "passwd", "session", "sessionid", "sid", "auth", "authorization", "email", "code", "signature"}


class FetchError(RuntimeError):
    """A network request was rejected or could not be completed safely."""


@dataclass
class FetchResponse:
    url: str
    status: int
    headers: dict[str, str]
    body: bytes
    redirects: list[str]


def _prefix(value: str) -> str:
    value = value if value.startswith("/") else "/" + value
    return value if value.endswith("/") else value + "/"


def normalize_url(url: str) -> str:
    if not isinstance(url, str) or not url.strip():
        raise ValueError("URL must be a non-empty string")
    parts = urlsplit(url.strip())
    scheme = parts.scheme.lower()
    if scheme not in {"http", "https"}:
        raise ValueError("Only HTTP and HTTPS URLs are allowed")
    if parts.username is not None or parts.password is not None or not parts.hostname:
        raise ValueError("URL credentials or missing hostname are not allowed")
    try:
        port = parts.port
    except ValueError as exc:
        raise ValueError("Malformed URL port") from exc
    if port is not None and port != (443 if scheme == "https" else 80):
        raise ValueError("Unexpected URL port")
    host = parts.hostname.lower().rstrip(".")
    path = parts.path or "/"
    decoded = unquote(path)
    if "\\" in decoded or "%2f" in path.lower() or "%5c" in path.lower():
        raise ValueError("Encoded path separators are not allowed")
    if "%2e" in path.lower() and any(x == ".." for x in decoded.split("/")):
        raise ValueError("Encoded path traversal is not allowed")
    segments = []
    for segment in path.split("/"):
        if segment in {"", "."}:
            continue
        if segment == "..":
            if segments:
                segments.pop()
        else:
            segments.append(segment)
    path = "/" + "/".join(segments)
    if parts.path.endswith("/") and path != "/":
        path += "/"
    netloc = f"[{host}]" if ":" in host else host
    return urlunsplit((scheme, netloc, path, parts.query, ""))


def validate_url(url: str, allowed_host: str, allowed_prefix: str, allow_root_resource: bool = False) -> str:
    value = normalize_url(url)
    parts = urlsplit(value)
    if (parts.hostname or "").lower().rstrip(".") != allowed_host.lower().rstrip("."):
        raise ValueError("URL host is outside the approved host allowlist")
    prefix = _prefix(allowed_prefix)
    path = parts.path or "/"
    in_scope = path == prefix[:-1] or path.startswith(prefix)
    root_resource = allow_root_resource and (
        path == "/robots.txt" or (path.count("/") == 1 and path.lower().startswith("/sitemap") and path.lower().endswith(".xml"))
    )
    if not in_scope and not root_resource:
        raise ValueError("URL path is outside the approved path prefix")
    return value


def is_public_address(value: str) -> bool:
    try:
        address = ipaddress.ip_address(value)
    except ValueError:
        return False
    return bool(address.is_global and not address.is_multicast and not address.is_unspecified)


def _resolve_public_ip(host: str, port: int, resolver=socket.getaddrinfo) -> str:
    try:
        literal = ipaddress.ip_address(host)
        addresses = [str(literal)]
    except ValueError:
        try:
            records = resolver(host, port, type=socket.SOCK_STREAM)
        except OSError as exc:
            raise FetchError(f"DNS resolution failed: {exc}") from exc
        addresses = [record[4][0] for record in records if record[4]]
    if not addresses:
        raise FetchError("DNS returned no addresses")
    if any(not is_public_address(item) for item in addresses):
        raise FetchError("Host resolved to a non-public IP address")
    return addresses[0]


class _PinnedHTTP(http.client.HTTPConnection):
    def __init__(self, host, port, ip, timeout):
        super().__init__(host, port=port, timeout=timeout)
        self.ip = ip

    def connect(self):
        self.sock = socket.create_connection((self.ip, self.port), self.timeout, self.source_address)


class _PinnedHTTPS(_PinnedHTTP):
    def connect(self):
        raw = socket.create_connection((self.ip, self.port), self.timeout, self.source_address)
        self.sock = ssl.create_default_context().wrap_socket(raw, server_hostname=self.host)


class SafeFetcher:
    """GET-only HTTP client pinned to a validated public IP address."""
    def __init__(self, allowed_host, allowed_prefix, timeout=TIMEOUT, max_bytes=MAX_BYTES, resolver=socket.getaddrinfo):
        self.allowed_host = allowed_host.lower().rstrip(".")
        self.allowed_prefix = _prefix(allowed_prefix)
        self.timeout, self.max_bytes, self.resolver = timeout, max_bytes, resolver

    def _once(self, url):
        parts = urlsplit(url)
        host = parts.hostname or ""
        port = 443 if parts.scheme == "https" else 80
        ip = _resolve_public_ip(host, port, self.resolver)
        cls = _PinnedHTTPS if parts.scheme == "https" else _PinnedHTTP
        conn = cls(host, port, ip, self.timeout)
        path = parts.path or "/"
        if parts.query:
            path += "?" + parts.query
        host_header = f"[{host}]" if ":" in host else host
        try:
            conn.request("GET", path, headers={
                "Host": host_header, "User-Agent": USER_AGENT,
                "Accept": "text/html,application/xml,text/plain;q=0.9,*/*;q=0.1",
                "Accept-Encoding": "identity", "Connection": "close",
            })
            response = conn.getresponse()
            body = response.read(self.max_bytes + 1)
            if len(body) > self.max_bytes:
                raise FetchError("Response exceeded the configured body-size cap")
            headers = {key.lower(): value for key, value in response.getheaders()}
            return FetchResponse(url, response.status, headers, body, [])
        except (OSError, http.client.HTTPException, ssl.SSLError) as exc:
            raise FetchError(f"HTTP request failed: {exc}") from exc
        finally:
            conn.close()

    def fetch(self, url, allow_root_resource=False):
        current = validate_url(url, self.allowed_host, self.allowed_prefix, allow_root_resource)
        seen, redirects = set(), []
        for hop in range(MAX_REDIRECTS + 1):
            if current in seen:
                raise FetchError("Redirect loop detected")
            seen.add(current)
            response = self._once(current)
            location = response.headers.get("location")
            if response.status not in REDIRECTS or not location:
                response.url, response.redirects = current, redirects
                return response
            if hop == MAX_REDIRECTS:
                raise FetchError("Redirect limit exceeded")
            current = validate_url(urljoin(current, location), self.allowed_host, self.allowed_prefix, allow_root_resource)
            redirects.append(current)
        raise FetchError("Redirect limit exceeded")


class _HTML(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title, self.description, self.lang, self.canonical, self.robots = [], "", "", "", ""
        self.h1, self.links, self.images = [], [], []
        self.json_ld_count = 0
        self.in_title, self.h1_parts = False, None

    def handle_starttag(self, tag, attrs):
        a = {k.lower(): v for k, v in attrs if k}
        tag = tag.lower()
        if tag == "html":
            self.lang = a.get("lang", "") or ""
        elif tag == "title":
            self.in_title = True
        elif tag == "h1":
            self.h1_parts = []
        elif tag == "meta":
            name = (a.get("name") or "").lower()
            if name == "description":
                self.description = a.get("content", "") or ""
            elif name == "robots":
                self.robots = a.get("content", "") or ""
        elif tag == "link" and "canonical" in (a.get("rel") or "").lower().split() and not self.canonical:
            self.canonical = a.get("href", "") or ""
        elif tag == "a" and a.get("href"):
            self.links.append(a["href"])
        elif tag == "img":
            self.images.append({"src": a.get("src", "") or "", "alt": a.get("alt")})
        elif tag == "script" and (a.get("type") or "").lower() == "application/ld+json":
            self.json_ld_count += 1

    def handle_endtag(self, tag):
        if tag.lower() == "title":
            self.in_title = False
        elif tag.lower() == "h1" and self.h1_parts is not None:
            self.h1.append(" ".join("".join(self.h1_parts).split()))
            self.h1_parts = None

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)
        if self.h1_parts is not None:
            self.h1_parts.append(data)


def parse_html(html: str) -> dict:
    parser = _HTML()
    parser.feed(html)
    parser.close()
    return {
        "title": " ".join("".join(parser.title).split()),
        "description": parser.description.strip(), "lang": parser.lang.strip(),
        "canonical": parser.canonical.strip(), "robots": parser.robots.strip(),
        "h1": parser.h1, "links": parser.links, "images": parser.images,
        "json_ld_count": parser.json_ld_count,
    }


def parse_sitemap(xml_text: str, allowed_host: str, allowed_prefix: str) -> dict:
    if re.search(r"<!\s*(DOCTYPE|ENTITY)\b", xml_text, re.IGNORECASE):
        raise ValueError("DTD and entity declarations are not allowed in sitemaps")
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError as exc:
        raise ValueError(f"Invalid sitemap XML: {exc}") from exc
    kind = root.tag.rsplit("}", 1)[-1].lower()
    if kind not in {"urlset", "sitemapindex"}:
        raise ValueError("Unsupported sitemap document type")
    urls, sitemaps, skipped = [], [], 0
    for node in root.iter():
        if node.tag.rsplit("}", 1)[-1].lower() != "loc" or not node.text:
            continue
        try:
            value = validate_url(node.text.strip(), allowed_host, allowed_prefix)
        except ValueError:
            skipped += 1
            continue
        (sitemaps if kind == "sitemapindex" else urls).append(value)
    return {"type": kind, "urls": list(dict.fromkeys(urls)), "sitemaps": list(dict.fromkeys(sitemaps)), "skipped": skipped}


def redact_url(url: str) -> str:
    try:
        parts = urlsplit(url)
        host = parts.hostname or ""
        host = f"[{host}]" if ":" in host else host
        if parts.port:
            host += f":{parts.port}"
        pairs = []
        for key, value in parse_qsl(parts.query, keep_blank_values=True):
            if key.lower() in SENSITIVE_KEYS or any(x in key.lower() for x in ("token", "secret", "password", "email", "session", "key")):
                value = "[REDACTED]"
            pairs.append((key, value))
        return urlunsplit((parts.scheme, host, parts.path, urlencode(pairs), ""))
    except Exception:
        return "[URL REDACTED]"


class Crawler:
    def __init__(self, start_url, allowed_host, allowed_prefix=None, max_pages=MAX_PAGES,
                 timeout=TIMEOUT, max_bytes=MAX_BYTES, min_delay=MIN_DELAY,
                 fetcher=None, sleeper=time.sleep, clock=time.monotonic, user_agent=USER_AGENT):
        if not 1 <= int(max_pages) <= MAX_PAGES:
            raise ValueError(f"max_pages must be between 1 and {MAX_PAGES}")
        if timeout <= 0 or max_bytes <= 0 or min_delay < 0:
            raise ValueError("timeout and max_bytes must be positive; min_delay cannot be negative")
        normalized = normalize_url(start_url)
        path = urlsplit(normalized).path or "/"
        default_prefix = path if path.endswith("/") else path.rsplit("/", 1)[0] + "/"
        prefix = _prefix(allowed_prefix or default_prefix)
        self.start_url = validate_url(normalized, allowed_host, prefix)
        self.allowed_host, self.allowed_prefix = allowed_host.lower().rstrip("."), prefix
        self.max_pages, self.timeout, self.max_bytes, self.min_delay = int(max_pages), timeout, max_bytes, float(min_delay)
        self.fetcher = fetcher or SafeFetcher(allowed_host, prefix, timeout, max_bytes)
        self.sleeper, self.clock, self.user_agent, self.last_request = sleeper, clock, user_agent, None

    def _fetch(self, url, allow_root_resource=False):
        if self.last_request is not None:
            wait = self.min_delay - (self.clock() - self.last_request)
            if wait > 0:
                self.sleeper(wait)
        self.last_request = self.clock()
        return self.fetcher.fetch(url, allow_root_resource=allow_root_resource)

    def _robots(self, skipped):
        parts = urlsplit(self.start_url)
        url = urlunsplit((parts.scheme, parts.netloc, "/robots.txt", "", ""))
        try:
            response = self._fetch(url, allow_root_resource=True)
        except Exception as exc:
            skipped.append({"url": redact_url(url), "status": "BLOCKED", "reason": f"robots.txt could not be verified: {exc}"})
            return None, [], "BLOCKED"
        if response.status == 404:
            return None, [], "NOT_FOUND_DEFAULT_ALLOW"
        if response.status != 200:
            skipped.append({"url": redact_url(url), "status": "BLOCKED", "reason": f"robots.txt returned HTTP {response.status}; fail-closed"})
            return None, [], "BLOCKED"
        parser = RobotFileParser()
        parser.set_url(url)
        parser.parse(response.body.decode("utf-8", errors="replace").splitlines())
        return parser, parser.site_maps() or [], "FETCHED"

    def _sitemaps(self, locations, skipped):
        origin = urlsplit(self.start_url)
        candidates = list(locations) + [urlunsplit((origin.scheme, origin.netloc, "/sitemap.xml", "", ""))]
        urls, checked, seen = [], [], set()
        while candidates and len(checked) < 5:
            raw = candidates.pop(0)
            try:
                url = validate_url(raw, self.allowed_host, self.allowed_prefix, allow_root_resource=True)
            except ValueError:
                skipped.append({"url": redact_url(raw), "status": "NOT TESTED", "reason": "Sitemap is outside approved host policy"})
                continue
            if url in seen:
                continue
            seen.add(url)
            try:
                response = self._fetch(url, allow_root_resource=True)
            except Exception as exc:
                skipped.append({"url": redact_url(url), "status": "NOT VERIFIED", "reason": str(exc)})
                continue
            checked.append(redact_url(url))
            if response.status == 404:
                continue
            if response.status != 200:
                skipped.append({"url": redact_url(url), "status": "NOT VERIFIED", "reason": f"Sitemap returned HTTP {response.status}"})
                continue
            try:
                parsed = parse_sitemap(response.body.decode("utf-8", errors="replace"), self.allowed_host, self.allowed_prefix)
            except ValueError as exc:
                skipped.append({"url": redact_url(url), "status": "FAIL", "reason": str(exc)})
                continue
            urls.extend(parsed["urls"])
            candidates.extend(item for item in parsed["sitemaps"] if item not in seen)
            if parsed["skipped"]:
                skipped.append({"url": redact_url(url), "status": "NOT TESTED", "reason": f"{parsed['skipped']} sitemap locations were outside scope"})
        return list(dict.fromkeys(urls)), checked

    def run(self):
        started, pages, skipped = datetime.now(timezone.utc).isoformat(), [], []
        robots, sitemap_locations, robots_status = self._robots(skipped)
        if robots_status == "BLOCKED":
            skipped.append({"url": redact_url(self.start_url), "status": "BLOCKED", "reason": "Crawl stopped because robots.txt policy could not be verified"})
            return self._result(started, pages, skipped, robots_status, [], "BLOCKED")
        sitemap_urls, checked = self._sitemaps(sitemap_locations, skipped)
        queue, queued, visited = [self.start_url] + [u for u in sitemap_urls if u != self.start_url], set(), set()
        queued.update(queue)
        while queue and len(visited) < self.max_pages:
            current = queue.pop(0)
            if current in visited:
                continue
            visited.add(current)
            if robots is not None and not robots.can_fetch(self.user_agent, current):
                skipped.append({"url": redact_url(current), "status": "BLOCKED", "reason": "Disallowed by robots.txt"})
                continue
            try:
                response = self._fetch(current)
            except Exception as exc:
                skipped.append({"url": redact_url(current), "status": "NOT VERIFIED", "reason": str(exc)})
                continue
            content_type = response.headers.get("content-type", "")
            page = {"url": redact_url(response.url), "http_status": response.status, "content_type": content_type,
                    "redirects": [redact_url(x) for x in response.redirects], "title": "", "description": "",
                    "lang": "", "canonical": "", "robots": "", "h1": [], "links": [], "images": [], "json_ld_count": 0}
            if response.status == 200 and ("html" in content_type.lower() or not content_type):
                data = parse_html(response.body.decode("utf-8", errors="replace"))
                for key in ("title", "description", "lang", "robots", "h1", "json_ld_count"):
                    page[key] = data[key]
                page["canonical"] = redact_url(urljoin(response.url, data["canonical"])) if data["canonical"] else ""
                page["links"] = [redact_url(urljoin(response.url, href)) for href in data["links"] if urlsplit(urljoin(response.url, href)).scheme in {"http", "https"}]
                page["images"] = [{"src": redact_url(urljoin(response.url, item["src"])) if item["src"] and urlsplit(urljoin(response.url, item["src"])).scheme in {"http", "https"} else "", "alt": item["alt"]} for item in data["images"]]
                for href in data["links"]:
                    try:
                        candidate = validate_url(urljoin(response.url, href), self.allowed_host, self.allowed_prefix)
                    except ValueError:
                        continue
                    if candidate not in queued and candidate not in visited:
                        queue.append(candidate)
                        queued.add(candidate)
            pages.append(page)
        if queue:
            skipped.extend({"url": redact_url(url), "status": "NOT TESTED", "reason": "Maximum page budget reached"} for url in queue)
        return self._result(started, pages, skipped, robots_status, checked, "COMPLETED_WITH_SKIPS" if skipped else "COMPLETED")

    def _result(self, started, pages, skipped, robots_status, checked, status):
        return {
            "schema_version": "1.0", "tool_version": TOOL_VERSION, "scan_id": str(uuid.uuid4()),
            "started_at": started, "finished_at": datetime.now(timezone.utc).isoformat(),
            "target": {"start_url": redact_url(self.start_url), "host": self.allowed_host, "path_prefix": self.allowed_prefix,
                       "authorization_source": "Owner supplied this exact public target in the task request"},
            "limits": {"max_pages": self.max_pages, "concurrency": 1, "min_delay_seconds": self.min_delay,
                       "timeout_seconds": self.timeout, "max_response_bytes": self.max_bytes, "max_redirects": MAX_REDIRECTS, "retries": 0},
            "robots_status": robots_status, "sitemaps_checked": checked, "pages_crawled": len(pages),
            "pages": pages, "skipped": skipped, "crawl_status": status,
            "scope_note": "Read-only GET crawl; same approved host and path prefix only; external links are not crawled.",
        }


def render_markdown_report(result: dict) -> str:
    target = result.get("target", {})
    lines = ["# SEO Spider Web — Read-only Crawl Report", "",
             f"- Scan ID: `{result.get('scan_id', '')}`", f"- Target: `{target.get('start_url', '')}`",
             f"- Host: `{target.get('host', '')}`", f"- Path prefix: `{target.get('path_prefix', '')}`",
             f"- Started: `{result.get('started_at', '')}`", f"- Finished: `{result.get('finished_at', '')}`",
             f"- Crawl status: **{result.get('crawl_status', 'NOT VERIFIED')}**",
             f"- Robots: `{result.get('robots_status', 'NOT TESTED')}`",
             f"- Pages crawled: **{result.get('pages_crawled', 0)}**",
             f"- Skipped / unverified: **{len(result.get('skipped', []))}**", "", "## Crawl limits", "",
             "```json", json.dumps(result.get("limits", {}), indent=2), "```", "",
             "## Page inventory", "", "| URL | HTTP | Title | Language | H1 count |", "|---|---:|---|---|---:|"]
    for page in result.get("pages", []):
        url = str(page.get("url", "")).replace("|", "%7C")
        title = str(page.get("title", "")).replace("|", "\\|").replace("\n", " ")
        lines.append(f"| {url} | {page.get('http_status', '')} | {title} | {page.get('lang', '')} | {len(page.get('h1', []))} |")
    lines.extend(["", "## Skipped / unverified", ""])
    if not result.get("skipped"):
        lines.append("None recorded.")
    else:
        for item in result["skipped"]:
            lines.append(f"- **{item.get('status', 'NOT VERIFIED')}** `{item.get('url', '')}` — {item.get('reason', '')}")
    lines.extend(["", "> This is a crawl inventory, not a complete SEO verdict, ranking prediction, security test, or proof of indexing.", ""])
    return "\n".join(lines)
