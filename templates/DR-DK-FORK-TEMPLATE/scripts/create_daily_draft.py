#!/usr/bin/env python3
"""Create six editorial drafts plus one tool brief from explicitly supplied evidence."""
import json
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

STREAMS = [
    ("01-curated-news", "Curated general news", "Add a factual headline, publication date, primary source URL, independent corroboration and why it matters. Do not publish without fact-checking."),
    ("02-travel-news", "Travel news", "Add verified airline, destination, transport or travel-industry updates. Include source date, affected locations and practical impact."),
    ("03-github-news", "GitHub news", "Use actual repository releases, commits, issues, pull requests or official GitHub announcements. Link the exact evidence."),
    ("04-travel-diary", "Travel diary", "Owner-authored experience only. Mark AI-assisted text clearly and do not invent a trip, location or personal experience."),
    ("05-diamond-king-journal", "Diamond King AI / build journal", "Report only work that can be verified in GitHub commits, PRs, tests or deployments. Separate completed, blocked and not-tested items."),
    ("06-owner-diary", "Diamond Raja owner diary", "Use only facts and experiences supplied or explicitly approved by the owner. Never invent private thoughts, events or personal history."),
]
ALLOWED_VERIFICATION = {"primary_source_checked", "two_source_correlated", "owner_supplied", "github_api_metadata", "rss_feed_metadata"}
REQUIRED_FIELDS = {"title", "source_url", "source_type", "published_at", "checked_at", "claims", "verification_status"}

def validate_date(value: str, field: str, index: int) -> None:
    try:
        date.fromisoformat(value)
    except (TypeError, ValueError):
        raise ValueError(f"Evidence item {index}: {field} must be an ISO YYYY-MM-DD date.")

def load_evidence(path: Path) -> list[dict]:
    if not path.exists():
        return []
    payload = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(payload, dict) or not isinstance(payload.get("items"), list):
        raise ValueError("Evidence manifest must be an object with an items array.")
    validated = []
    for index, item in enumerate(payload["items"], start=1):
        if not isinstance(item, dict):
            raise ValueError(f"Evidence item {index} must be an object.")
        missing = REQUIRED_FIELDS - item.keys()
        if missing:
            raise ValueError(f"Evidence item {index} missing fields: {', '.join(sorted(missing))}")
        parsed = urlparse(item["source_url"])
        if parsed.scheme != "https" or not parsed.netloc:
            raise ValueError(f"Evidence item {index}: source_url must be an absolute HTTPS URL.")
        validate_date(item["published_at"], "published_at", index)
        validate_date(item["checked_at"], "checked_at", index)
        if item["verification_status"] not in ALLOWED_VERIFICATION:
            raise ValueError(f"Evidence item {index}: unsupported verification_status.")
        if not isinstance(item["claims"], list) or not item["claims"] or not all(isinstance(c, str) and c.strip() for c in item["claims"]):
            raise ValueError(f"Evidence item {index}: claims must be a non-empty array of strings.")
        corroborating = item.get("corroborating_urls", [])
        if not isinstance(corroborating, list) or not all(
            isinstance(u, str) and urlparse(u).scheme == "https" and urlparse(u).netloc for u in corroborating
        ):
            raise ValueError(f"Evidence item {index}: corroborating_urls must contain absolute HTTPS URLs.")
        if item["verification_status"] == "two_source_correlated" and not corroborating:
            raise ValueError(f"Evidence item {index}: two_source_correlated requires at least one corroborating URL.")
        validated.append(item)
    return validated

def add_section(lines: list[str], title: str, slug: str, guidance: str) -> None:
    lines.extend([
        f"## {title}", "", f"<!-- stream: {slug} -->", guidance, "",
        "**Headline:**", "", "**Source / evidence URL:**", "",
        "**Published / updated date:**", "", "**Fact-check notes:**", "",
        "**Editorial approval:** WAITING FOR OWNER", "",
    ])

def add_evidence_section(lines: list[str], items: list[dict]) -> None:
    lines.extend(["## Evidence intake", ""])
    if not items:
        lines.extend([
            "NO VERIFIED EVIDENCE PROVIDED. This is a blank editorial queue, not a news report.",
            "Add source records to `editorial/evidence/daily.json`; the workflow validates metadata but does not open URLs or independently verify claims.",
            "",
        ])
        return
    lines.extend([
        f"Evidence records supplied: {len(items)}. Metadata validation: PASS. Independent source review: NOT PERFORMED BY WORKFLOW.",
        "Every claim remains subject to human source review and owner approval; a valid manifest is not proof that its claims are true.",
        "GitHub API metadata confirms repository records only; it does not validate the truth of a commit message or the significance of a change.",
        "RSS/Atom metadata confirms that a configured feed listed an item; feed summaries and claims are not independently verified by this workflow.",
        "",
    ])
    for index, item in enumerate(items, start=1):
        lines.extend([
            f"### {index}. {item['title']}", "",
            f"- Source: {item['source_url']}",
            f"- Source type: {item['source_type']}",
            f"- Category: {item.get('category', 'not specified')}",
            f"- Publisher: {item.get('publisher', 'not specified')}",
            f"- Published / updated: {item['published_at']}",
            f"- Checked by submitter: {item['checked_at']}",
            f"- Evidence status: {item['verification_status']}",
            "- Claims:",
        ])
        lines.extend([f"  - {claim}" for claim in item["claims"]])
        for url in item.get("corroborating_urls", []):
            lines.append(f"- Corroborating source: {url}")
        lines.extend(["- Editorial status: WAITING FOR OWNER", ""])

def main(evidence_path: Path | None = None, output_root: Path | None = None) -> None:
    root = output_root or Path(".")
    manifest = evidence_path or root / "editorial/evidence/daily.json"
    evidence = load_evidence(manifest)
    today = datetime.now(timezone.utc).date().isoformat()
    out = root / "editorial/drafts" / f"{today}.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        print(f"Draft already exists: {out}")
        return
    lines = [
        f"# DR-DK OS Workflow — Daily Editorial Draft ({today})", "",
        "> STATUS: DRAFT — NOT FACT-CHECKED — NOT APPROVED — NOT PUBLISHED", "",
        "Owner / Publisher: Abu Taher | AI collaborator: Diamond King", "",
    ]
    add_evidence_section(lines, evidence)
    for slug, title, guidance in STREAMS:
        add_section(lines, title, slug, guidance)
    add_section(
        lines,
        "Daily free tool",
        "07-free-tool",
        "Select one useful tool for a relevant page. Test the actual tool, record evidence, explain limitations and include a clear privacy note. Do not claim tests that were not run.",
    )
    lines.extend([
        "## Affiliate resources (use only when relevant)", "",
        "Insert owner-approved Travelpayouts or Amazon links only when they genuinely support the article/tool. Preserve tracking URLs exactly and add an affiliate disclosure. Never add unrelated links.", "",
        "**Disclosure:** This draft may contain affiliate links. The publisher may earn a commission at no additional cost to the reader.", "",
        "## Publishing gate", "",
        "- [ ] Sources opened and dates checked by an editor",
        "- [ ] Claims independently corroborated where material",
        "- [ ] Images and third-party rights checked",
        "- [ ] Affiliate destinations and disclosure checked",
        "- [ ] Owner approval recorded",
        "- [ ] Blogger publication performed and URL recorded by an authorized publisher", "",
        "This workflow validates supplied evidence metadata and creates drafts only. It does not fetch or independently verify news, invent current news, or publish to Blogger.",
    ])
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Created {out}")

if __name__ == "__main__":
    main()
