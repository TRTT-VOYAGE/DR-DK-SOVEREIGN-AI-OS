#!/usr/bin/env python3
"""Create six editorial drafts plus one daily tool brief. Never invent or auto-publish."""
from datetime import datetime, timezone
from pathlib import Path

STREAMS = [
    ("01-curated-news", "Curated general news", "Add a factual headline, publication date, primary source URL, independent corroboration and why it matters. Do not publish without fact-checking."),
    ("02-travel-news", "Travel news", "Add verified airline, destination, transport or travel-industry updates. Include source date, affected locations and practical impact."),
    ("03-github-news", "GitHub news", "Use actual repository releases, commits, issues, pull requests or official GitHub announcements. Link the exact evidence."),
    ("04-travel-diary", "Travel diary", "Owner-authored experience only. Mark AI-assisted text clearly and do not invent a trip, location or personal experience."),
    ("05-diamond-king-journal", "Diamond King AI / build journal", "Report only work that can be verified in GitHub commits, PRs, tests or deployments. Separate completed, blocked and not-tested items."),
    ("06-owner-diary", "Diamond Raja owner diary", "Use only facts and experiences supplied or explicitly approved by the owner. Never invent private thoughts, events or personal history."),
]

def add_section(lines: list[str], title: str, slug: str, guidance: str) -> None:
    lines.extend([
        f"## {title}", "", f"<!-- stream: {slug} -->", guidance, "",
        "**Headline:**", "", "**Source / evidence URL:**", "",
        "**Published / updated date:**", "", "**Fact-check notes:**", "",
        "**Editorial approval:** WAITING FOR OWNER", "",
    ])

def main() -> None:
    today = datetime.now(timezone.utc).date().isoformat()
    out = Path("editorial/drafts") / f"{today}.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        print(f"Draft already exists: {out}")
        return
    lines = [
        f"# DR-DK OS Workflow — Daily Editorial Draft ({today})", "",
        "> STATUS: DRAFT — NOT FACT-CHECKED — NOT APPROVED — NOT PUBLISHED", "",
        "Owner / Publisher: Abu Taher | AI collaborator: Diamond King", "",
    ]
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
        "- [ ] Sources opened and dates checked",
        "- [ ] Claims independently corroborated where material",
        "- [ ] Images and third-party rights checked",
        "- [ ] Affiliate destinations and disclosure checked",
        "- [ ] Owner approval recorded",
        "- [ ] Blogger publication performed and URL recorded by an authorized publisher", "",
        "This workflow creates drafts only. It does not fetch or invent current news and does not publish to Blogger.",
    ])
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Created {out}")

if __name__ == "__main__":
    main()
