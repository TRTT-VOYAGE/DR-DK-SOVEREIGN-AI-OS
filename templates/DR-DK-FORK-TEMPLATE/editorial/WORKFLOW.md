# DR-DK OS Workflow

## Daily output
Create one reviewable draft containing six streams: curated general news, travel news, GitHub news, travel diary, Diamond King AI/build journal, and one free tool.

## Source and evidence rules
- GitHub build claims must link to real commits, pull requests, workflow runs or releases.
- News must cite primary sources, dates and relevant corroboration. Do not generate unsupported headlines.
- Diary entries must be owner-supplied or explicitly labelled fictional/AI-assisted; never invent personal experiences.
- Tool claims must be tested. State limitations and privacy implications.
- Affiliate links: only contextually relevant owner-supplied Travelpayouts/Amazon destinations; preserve tracking parameters and disclose affiliate relationships.

## Review and Blogger publishing
GitHub is the draft and evidence source of truth. The scheduled workflow only creates Markdown drafts. A human fact-checks, edits and approves the draft, then an authorized publisher performs Blogger publication and records the public URL. No Blogger credentials or publication token are included in this template.

## Automation boundary
The daily schedule is a GitHub Actions job. GitHub may require Actions to be enabled after forking. It does not connect to other repositories, fetch arbitrary news, run an AI model, publish to Blogger, deploy SaaS or prove that nine SaaS products are live.
