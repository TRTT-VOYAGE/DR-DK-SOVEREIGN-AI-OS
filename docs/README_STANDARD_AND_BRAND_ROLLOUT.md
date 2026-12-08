# README, Brand SVG and Link Rollout Standard

**System:** DR-DK SOVEREIGN AI OS 👑💎  
**Estate target:** 251 repository records currently visible to the linked owner account  
**Status:** Standard defined; estate-wide application and link checks are NOT TESTED.

## 1. Objective

Give every eligible repository a useful, technically accurate README with a consistent DR-DK identity, reliable owner links, actionable setup instructions, evidence-based status, and a clear route into the governed OS-AI workflow.

A shared visual identity must not erase each repository's purpose. The README must explain the actual code and product in that repository, not advertise unrelated products.

## 2. Brand asset

Canonical SVG:

- Source: `assets/brand/dr-dk-sovereign-os.svg`
- Canonical URL: `https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/blob/main/assets/brand/dr-dk-sovereign-os.svg?raw=1`
- Repository source: `https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`

Use the canonical SVG in eligible owned repositories. Do not copy it into upstream/fork repositories until the fork's license, contribution rules, and permission are verified. For private repositories, validate that the image renders for the intended audience; a public URL does not grant access to private repository content.

## 3. Required README sections

1. Name and one-sentence purpose.
2. What the code actually does and does not do.
3. Evidence-based status table: core, tests, CI, deployment, integrations.
4. Requirements and verified quick start.
5. Usage examples with expected behavior.
6. Architecture and data flow.
7. Configuration and secret-handling rules.
8. Test, lint, build and CI commands.
9. GitOps contribution and approval flow.
10. Working links to docs, issues, releases, app and OS registry.
11. Security reporting route.
12. Exact license and provenance status.
13. Maintainer/contribution information.

A README is not complete if it contains placeholders, invented badges, untested install commands, broken links, or claims unsupported by code/workflow evidence.

## 4. Link policy

Classify every link before reporting it:

- `PASS`: reachable and points to the intended resource.
- `BROKEN`: confirmed missing, invalid, or wrong destination.
- `AUTH_REQUIRED`: private or access-controlled; not counted as broken.
- `REDIRECTED`: destination changed; verify final destination is intended.
- `RATE_LIMITED`: check could not complete due to provider limits.
- `TIMEOUT`: no conclusion; retry with backoff.
- `NOT_TESTED`: not checked.

Check relative paths case-sensitively, anchors, same-repo links, cross-repo links, Pages/app URLs, external resources, badges, images, and SVGs. Never include credentials, signed query tokens, or secret-bearing URLs in reports.

## 5. Repository classification before edits

Classify each record as CORE, PRODUCT, SERVICE/LIBRARY, CONTENT/KNOWLEDGE, ARCHIVE/REFERENCE, EXTERNAL/FORK, or RESTRICTED. Record owner permissions, fork parent/upstream, license, default branch, archived/private status, and project pause/authorization state.

Only eligible owner-controlled repositories enter the mass README rollout. Forks, upstream mirrors, third-party code, archived projects, restricted vaults, and paused projects need specific handling. No mass rename, license replacement, code rewrite, or publication is implied by this standard.

## 6. Per-repository acceptance gate

A repository README PR is ready for owner review only when:

- Purpose is grounded in the actual repository contents.
- All template placeholders are removed.
- Setup, test, build and run commands are verified or explicitly marked NOT TESTED.
- SVG and required owner links are checked for the target audience.
- Link report has no unresolved confirmed broken in-scope links, or each exception is documented.
- License/provenance is accurately reported; no license is invented.
- Existing code, workflows, history and user content are preserved.
- PR includes exact files changed, checks, risk, and rollback notes.

## 7. Rollout model

1. Inventory and classify all repository records.
2. Pilot on the OS control plane and two explicitly authorized repositories.
3. Validate template, SVG rendering, link checker, CI, and PR workflow.
4. Generate repository-specific README proposals from each repo's actual metadata and code—not one generic copy.
5. Open separate scoped PRs in manageable batches; do not merge them.
6. Reconcile all link reports and owner review feedback.
7. Mark each repository complete only after merge and post-merge read-back.
8. Recheck published URLs after deployment.

## 8. Success metrics

Report separate counts for: inventoried, classified, README audited, README PR opened, README merged, links checked, links passing, confirmed broken links, auth-required links, unresolved checks, and post-merge verified. Do not collapse these into a misleading single “100%” score.
