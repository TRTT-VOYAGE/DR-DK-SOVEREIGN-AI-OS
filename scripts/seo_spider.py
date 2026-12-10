#!/usr/bin/env python3
"""Run the read-only SEO Spider Web crawler and write local reports."""
from __future__ import annotations
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from tools.seo_spider import Crawler, render_markdown_report


def build_parser():
    parser = argparse.ArgumentParser(description="Read-only SEO crawl of one explicitly allowlisted public host/path.")
    parser.add_argument("--url", required=True, help="Approved public start URL")
    parser.add_argument("--allow-host", required=True, help="Exact approved hostname")
    parser.add_argument("--allow-prefix", help="Approved URL path prefix (defaults to start URL directory)")
    parser.add_argument("--max-pages", type=int, default=100, help="Page cap (1-100; default: 100)")
    parser.add_argument("--json-out", default="seo-spider-report.json", help="Local JSON report path")
    parser.add_argument("--markdown-out", default="seo-spider-report.md", help="Local Markdown report path")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        result = Crawler(args.url, args.allow_host, args.allow_prefix, max_pages=args.max_pages).run()
    except (ValueError, RuntimeError) as exc:
        print(f"SEO Spider blocked: {exc}", file=sys.stderr)
        return 2
    json_path, markdown_path = Path(args.json_out), Path(args.markdown_out)
    json_path.parent.mkdir(parents=True, exist_ok=True)
    markdown_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\\n", encoding="utf-8")
    markdown_path.write_text(render_markdown_report(result), encoding="utf-8")
    print(f"Crawl status: {result['crawl_status']}")
    print(f"Pages crawled: {result['pages_crawled']}")
    print(f"JSON report: {args.json_out}")
    print(f"Markdown report: {args.markdown_out}")
    return 2 if result["crawl_status"] == "BLOCKED" else 0


if __name__ == "__main__":
    raise SystemExit(main())
