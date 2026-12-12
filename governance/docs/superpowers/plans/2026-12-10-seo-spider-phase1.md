# SEO Spider Web Phase 1 Implementation Plan

> **For agentic workers:** Implement this plan task-by-task with test-first changes. The Owner reviews and merges the resulting PR.

**Goal:** Add a dependency-free, read-only Python CLI crawler that safely inspects one explicitly allowlisted public site path and writes reproducible JSON/Markdown crawl reports.

**Architecture:** Keep the crawler in a focused standard-library module under `tools/`, expose a small CLI under `scripts/`, and test all network behavior through deterministic fixtures. Network requests use GET only, resolve and validate public IPs, connect to the validated address, manually validate redirects, honor robots.txt, and remain within one exact host and path prefix.

**Tech Stack:** Python 3.11+, standard library only (`http.client`, `socket`, `ssl`, `ipaddress`, `urllib`, `html.parser`, `xml.etree.ElementTree`, `unittest`).

**Spec:** `docs/GITHUB-SEO-SPIDER-WEB-BLUEPRINT-V1.md`

## Global Constraints

- Read-only GET requests only; no scripts, forms, uploads, publishing, website edits, DNS changes or deployment.
- Explicit target host and path-prefix allowlist; external links are recorded but never recursively crawled.
- Reject non-HTTP(S), embedded credentials, unexpected ports, malformed URLs and non-public IPv4/IPv6 destinations.
- Revalidate each redirect; redirects remain on the approved host and inside the approved path prefix, except the fixed root `/robots.txt` and root sitemap discovery requests.
- Redirect limit 5; maximum 100 pages; concurrency 1 (below the maximum of 2); at least 1 second between requests to the same host; 15-second timeout; 2 MiB response cap; no automatic retry.
- Respect robots.txt and stop on ambiguous policy or repeated server errors.
- Redact sensitive query parameters; do not retain raw page bodies in reports.
- No third-party dependencies, paid services, credentials, cookies, browser automation, database or scheduled scans.
- The initial target supplied by the Owner is `https://trtt-voyage.github.io/TRTTVOYAGE/`; target audit remains read-only.
- No claim of SEO correctness, ranking improvement, indexing, deployment or full v1 completion.

## File Map

- Create `tools/seo_spider.py`: URL policy, pinned-IP HTTP fetcher, HTML/sitemap parsing, bounded crawler and report rendering.
- Create `scripts/seo_spider.py`: CLI argument parsing and local report output.
- Create `tests/test_seo_spider.py`: unit and fixture tests; no live network calls.
- Create `.github/workflows/seo-spider-phase1.yml`: read-only Python 3.11 unit-test gate on feature pushes and PRs.
- Create this plan under `docs/superpowers/plans/`.

## Review Focus

1. DNS rebinding or mixed public/private DNS answers must fail closed; test all returned addresses.
2. Redirects to another host or outside the approved path prefix must be rejected; test both.
3. Robots rules must prevent disallowed paths from being fetched; test disallow behavior.
4. Sitemap entries must not escape the host/path allowlist; test same-host and off-scope entries.
5. Oversized responses, redirect loops and sensitive query parameters must not leak or bypass limits; test size and redaction.

---

### Task 1: URL policy and bounded HTTP fetch

**Files:**
- Create: `tools/seo_spider.py`
- Test: `tests/test_seo_spider.py`

**Interfaces:**
- Produces: `normalize_url(url) -> str`, `validate_url(url, allowed_host, allowed_prefix, allow_root_resource=False) -> str`, `is_public_address(value) -> bool`, `FetchResponse`, `SafeFetcher.fetch(url, allow_root_resource=False) -> FetchResponse`.

- [x] Write tests for URL normalization, credentials/scheme/port rejection, public/private IP classification, mixed DNS answers, redirect host/prefix enforcement, redirect loops and response-size caps.
- [x] Run the focused unittest command and observe the expected import/behavior failures.
- [x] Implement the minimal policy and pinned-IP GET fetcher using the standard library only.
- [x] Re-run the focused tests and inspect all results.

### Task 2: Robots, sitemap and HTML discovery

**Files:**
- Modify: `tools/seo_spider.py`
- Test: `tests/test_seo_spider.py`

**Interfaces:**
- Consumes: Task 1 `SafeFetcher` and `FetchResponse`.
- Produces: `parse_html(html) -> dict`, `parse_sitemap(xml_text, allowed_host, allowed_prefix) -> dict`, `Crawler.run() -> dict`.

- [x] Add fixture tests for title/description/lang/canonical/headings/links/images/JSON-LD extraction.
- [x] Add sitemap URL-set and sitemap-index tests; reject external and out-of-prefix entries.
- [x] Add fake-fetcher tests for robots disallow, same-host traversal, external-link exclusion and page limits.
- [x] Implement robots-aware, sequential bounded discovery and metadata extraction.
- [x] Run the focused tests and inspect all results.

### Task 3: Reports and CLI

**Files:**
- Create: `scripts/seo_spider.py`
- Modify: `tools/seo_spider.py`
- Test: `tests/test_seo_spider.py`

**Interfaces:**
- Consumes: `Crawler.run()`.
- Produces: `render_markdown_report(result) -> str` and CLI flags `--url`, `--allow-host`, optional `--allow-prefix`, `--max-pages`, `--json-out`, `--markdown-out`.

- [x] Test report redaction and stable fields without network access.
- [x] Implement JSON and Markdown report output; keep reports local and do not upload them.
- [x] Run the focused tests and full repository unittest suite.
- [x] Read back every changed file, inspect the complete diff, and open one focused PR.

## Owner Run Command

Run from the repository root after the PR is merged or the branch is checked out locally:

```bash
python scripts/seo_spider.py \
  --url "https://trtt-voyage.github.io/TRTTVOYAGE/" \
  --allow-host "trtt-voyage.github.io" \
  --allow-prefix "/TRTTVOYAGE/" \
  --max-pages 100 \
  --json-out ".seo-spider-reports/trttvoyage-seo-spider.json" \
  --markdown-out ".seo-spider-reports/trttvoyage-seo-spider.md"
```

The command creates its local output directory automatically. `.seo-spider-reports/` is gitignored, so generated crawl output is not committed accidentally. The command does not publish or modify the target website.

## Verification Commands

- Focused: `python -m unittest discover -s tests -p "test_seo_spider.py" -v`
- Full suite: `python -m unittest discover -s tests -v`
- CLI help: `python scripts/seo_spider.py --help`

## Explicit Non-Goals for this PR

- No production scan scheduled or automatically triggered by CI.
- No changes to `TRTTVOYAGE` website source or GitHub Pages configuration.
- No GitHub PR planner, SEO rule engine, multilingual quality judgement, dashboard or automatic fixes.
- No claim that the Owner's target has been live-crawled; the runtime environment may not have outbound network access.


## Execution Evidence

- PR: [#536](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/536)
- Branch: `feature/seo-spider-phase1-2026-12-10`
- Base SHA: `ed661efee74b012571cf61748b6066580765b550`
- Code and workflow SHA verified: `18b0f6cc3d52bdb28766ee9d22aa8bb80067a548`
- Focused SEO Spider workflow run `48648238474`: PASS — 23 tests; CLI `--help` validation PASS.
- Full Repository Auditor Tests run `48648238705`: PASS — 511 tests, 1 skipped.
- Regression runner `48648238399`: PASS.
- Strict MkDocs build `48648238352`: PASS.
- Other PR workflows at the verified head: completed successfully.
- Independent review gate `48648238323`: workflow completed in **NOT REQUIRED — SOLO OWNER MODE**; no independent human approval is claimed.
- Local CLI help and Python compilation checks were run. The later evidence-only plan commit does not change crawler, tests or workflow code; all implementation checks above ran against the recorded code/workflow SHA.
- Target live crawl: **NOT TESTED**. No live website mutation, deployment, DNS change or publication was performed.
