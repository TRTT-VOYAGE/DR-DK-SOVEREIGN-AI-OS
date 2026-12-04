#!/usr/bin/env python3
"""Collect metadata from owner-authorized RSS/Atom feeds into the editorial evidence queue."""
import html
import json
import re
from datetime import date, datetime, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
FEEDS_FILE = ROOT / "editorial/sources/feeds.json"
MANIFEST = ROOT / "editorial/evidence/daily.json"
MAX_FEEDS = 10
MAX_ITEMS_PER_FEED = 12
MAX_RESPONSE_BYTES = 2_000_000

class TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
    def handle_data(self, data):
        self.parts.append(data)
    def text(self):
        return re.sub(r"\\s+", " ", html.unescape(" ".join(self.parts))).strip()

def clean_text(value):
    parser = TextExtractor()
    parser.feed(value or "")
    return parser.text()[:1200]

def secure_url(value):
    parsed = urlparse(value or "")
    return parsed.scheme == "https" and bool(parsed.netloc)

def parse_date(value):
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        try:
            parsed = parsedate_to_datetime(value)
        except (TypeError, ValueError, OverflowError):
            return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.date().isoformat()

def fetch_feed(url):
    request = Request(url, headers={
        "User-Agent": "DR-DK-Editorial-RSS-Collector/1.0 (+https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS)",
        "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml",
    })
    with urlopen(request, timeout=20) as response:
        payload = response.read(MAX_RESPONSE_BYTES + 1)
    if len(payload) > MAX_RESPONSE_BYTES:
        raise ValueError("Feed response exceeds 2 MB safety limit.")
    return ET.fromstring(payload)

def local_name(tag):
    return tag.rsplit("}", 1)[-1].lower()

def child_text(node, names):
    for child in list(node):
        if local_name(child.tag) in names and child.text:
            return child.text.strip()
    return ""

def entry_link(node):
    for child in list(node):
        if local_name(child.tag) == "link":
            href = child.attrib.get("href")
            if href and child.attrib.get("rel", "alternate") == "alternate":
                return href
            if child.text:
                return child.text.strip()
    return ""

def feed_entries(root):
    channel = next((node for node in list(root) if local_name(node.tag) == "channel"), root)
    return [node for node in list(channel) if local_name(node.tag) in {"item", "entry"}]

def normalize_entry(node, feed, today):
    title = clean_text(child_text(node, {"title"}))
    link = entry_link(node)
    summary = clean_text(child_text(node, {"description", "summary", "content"}))
    published = child_text(node, {"pubdate", "published", "updated", "date"})
    published_at = parse_date(published)
    if not title or not secure_url(link) or not published_at:
        return None
    claims = [f"The configured feed lists an item titled: {title}."]
    if summary:
        claims.append(f"Feed-provided summary (not independently verified): {summary}")
    return {
        "title": title,
        "source_url": link,
        "source_type": "rss_feed_metadata",
        "category": feed["category"],
        "publisher": feed["publisher"],
        "feed_url": feed["feed_url"],
        "published_at": published_at,
        "checked_at": today,
        "claims": claims,
        "verification_status": "rss_feed_metadata",
        "corroborating_urls": [],
    }

def collect(feeds_file=FEEDS_FILE, manifest=MANIFEST):
    config = json.loads(feeds_file.read_text(encoding="utf-8"))
    feeds = config.get("feeds", []) if isinstance(config, dict) else None
    if not isinstance(feeds, list):
        raise ValueError("Feed configuration must contain a feeds array.")
    if len(feeds) > MAX_FEEDS:
        raise ValueError(f"Configure no more than {MAX_FEEDS} feeds.")
    existing = json.loads(manifest.read_text(encoding="utf-8")) if manifest.exists() else {"items": []}
    if not isinstance(existing, dict) or not isinstance(existing.get("items"), list):
        raise ValueError("Evidence manifest must contain an items array.")
    items = existing["items"]
    known = {item.get("source_url") for item in items if isinstance(item, dict)}
    today = date.today().isoformat()
    added = 0
    for feed in feeds:
        if not isinstance(feed, dict) or feed.get("category") not in {"general_news", "travel_news"}:
            raise ValueError("Each feed needs category general_news or travel_news.")
        if feed.get("permission_status") != "owner_confirmed":
            print(f"SKIP {feed.get('publisher', 'unnamed')}: feed-use permission not owner-confirmed.")
            continue
        if not secure_url(feed.get("feed_url")) or not secure_url(feed.get("terms_url")):
            raise ValueError("Authorized feeds require HTTPS feed_url and terms_url.")
        if not feed.get("publisher", "").strip():
            raise ValueError("Authorized feeds require a publisher name.")
        try:
            root = fetch_feed(feed["feed_url"])
            entries = feed_entries(root)
        except Exception as exc:
            print(f"FEED ERROR {feed['publisher']}: {type(exc).__name__}: {exc}")
            continue
        for node in entries[:MAX_ITEMS_PER_FEED]:
            record = normalize_entry(node, feed, today)
            if not record or record["source_url"] in known:
                continue
            items.append(record)
            known.add(record["source_url"])
            added += 1
    existing["items"] = items[-300:]
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps(existing, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
    print(f"Added {added} new RSS/Atom metadata record(s).")
    return added

if __name__ == "__main__":
    collect()
