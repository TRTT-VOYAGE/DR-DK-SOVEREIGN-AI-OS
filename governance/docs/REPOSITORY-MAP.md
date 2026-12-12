# TRTT Voyage GitHub Repository Map

**Audit date:** 30 November 2026  
**Purpose:** Establish a truthful, reviewable map before repository cleanup or new product builds.  
**Primary source of truth:** GitHub repositories and their own verified files.  
**Policy:** Preserve history and upstream credit. No bulk deletion, transfer, visibility change, or default-branch write is included in this map.

## 1. Scope and evidence boundary

- The connected GitHub repository listing returned 100 repositories for `TRTT-VOYAGE` at offset 0 and 0 at offset 100 in this inspection. The unfiltered listing also returned the same 100 records, all owned by `TRTT-VOYAGE`.
- All 100 returned records reported push permission in the connector snapshot. This is an access snapshot, not proof of complete account-wide coverage.
- The existing [Repository Registry](REPOSITORY-REGISTRY.md) contains a separate 30 November search snapshot of 192 results, including 172 results from a fork-only search. That snapshot and this connector listing are different queries and are **not reconciled**.
- The directly accessible repository `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` did not appear in the 100-row listing response, but its files and branches were readable by exact repository path.
- This is a first-pass classification of the repositories whose READMEs were inspected in this task. It is not a full source-code, upstream-parent, licence, security, dependency, deployment, or per-repository quality audit.

## 2. Canonical governance and identity repositories

| Repository | Proposed role | Evidence / boundary |
|---|---|---|
| [DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) | **Governance / architecture control plane** | Early-stage research and architecture project. Not production-ready. Holds capability contracts, workflow architecture, memory and the metadata inventory workflow. |
| [TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-) | **Command center / operational memory hub** | README identifies this as the working control desk, documentation hub and append-only memory archive. It does not prove every integration is active. |
| [TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT) | **Private operational vault** | Private repository. README describes protected memory, decisions, recovery and owner-review procedures. Keep private; do not mirror sensitive content into public repositories. |
| [abu-taher](https://github.com/TRTT-VOYAGE/abu-taher) | **Public founder profile / portfolio** | README presents Abu Taher, TRTT Voyage and the learning/building portfolio. CV PR #15 was OPEN and unmerged at the time checked. |
| [TRTT-VOYAGE-DIAMOND-KING---TRTT-MAGIC-HTML](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING---TRTT-MAGIC-HTML) | **Legacy standalone dashboard / presentation artifact** | README says canonical maintained memory lives in the command-center repository. Do not treat this legacy HTML copy as the source of truth. |

## 3. TRTT-owned project and creative portfolio

These entries are supported by the README content inspected in this pass. Their current deployment and runtime status still require separate testing.

| Repository | Classification | Evidence / next verification |
|---|---|---|
| [TRTT-VOYAGE-NEWS-MY-FIRST-PROJECT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-NEWS-MY-FIRST-PROJECT) | **TRTT Voyage publishing / website project candidate** | README describes News, Travel, AI and Tools. It calls itself the website/app source but also points to a legacy repository path; canonical deployment/source relationship needs reconciliation. |
| [TRTT-VOYAGE-RISE-FROM-ASHES-STUDIO](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-RISE-FROM-ASHES-STUDIO) | **TRTT editorial writing studio / Blogger draft workflow** | README describes a mobile-first writing studio and a Blogger DRAFT-only workflow. Workflow secrets and successful execution are not verified here. |
| [TRTT-VOYAGE-AFFILIATE-COMPASS](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-AFFILIATE-COMPASS) | **TRTT-owned affiliate operations concept** | README describes a Travelpayouts-linked operations platform. Working integration, data accuracy and product readiness are not verified. |
| [TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-) | **Human–AI learning journal / product concept** | README explicitly says curated journal and product planning; not a deployed SaaS or multi-user application. Repository name spelling is retained exactly as GitHub reports it. |
| [TRTT-VOYAGE-ASHES-FALL-KING](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ASHES-FALL-KING) | **Experimental command-center / builder prototype** | README describes a standalone command center and forge. Claims about originality and zero borrowed code require source/upstream review before being repeated as facts. |
| [TRTT-VOYAGE-MUSE-GIFT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-MUSE-GIFT) | **Standalone creative / learning microsite** | README describes a TRTT creative project and transparent human–AI roles. Deployment access is described as SSO-protected on non-custom domains. |
| [TRTT-VOYAGE-MUSE-DIARY](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-MUSE-DIARY) | **Creative keepsake / AI transparency page** | README describes a single-page keepsake, not a commercial product. |
| [TRTT-VOYAGE-FAMILY-PROJECT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-FAMILY-PROJECT) | **Personal family project** | README contains children’s names and a personal family letter. **Privacy review required**; no visibility change was made. Owner should decide whether this repository should remain public or become private. |

## 4. Placeholder and research repositories

| Repository | Classification | Evidence / next action |
|---|---|---|
| [TRTT-VOYAGE-BLOGGER-BACK-UP](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-BLOGGER-BACK-UP) | **Placeholder / purpose pending** | Inspected README says it contains only a README and no application source, workflow or documented function. Not verified as a working backup. |
| [awesome-travel-blogging](https://github.com/TRTT-VOYAGE/awesome-travel-blogging) | **Travel-blogging research / curated resource list** | README identifies a curated list and credits an external Awesome Lists source. Fork parent, licence and local modifications need verification. |
| [TRTT-VOYAGE-NEWS-MY-FIRST-PROJECT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-NEWS-MY-FIRST-PROJECT) | **Main TRTT content workstream candidate** | Keep separate from personal learning forks; verify actual Pages/Vercel production source before changing any deployment settings. |

## 5. External repositories and upstream sources — out of scope

This project does not audit, clone, modify, dispatch workflows to, or open issues/PRs in repositories owned by other people or organizations. Upstream sources are not part of the TRTT repository work queue.

TRTT-owned forks and adaptations remain separate repositories under the owner's GitHub account. They are not automatically audited or modified. If one is genuinely needed for a specific TRTT task, record the reason, preserve its own history and attribution, and limit the work to that single owner-authorized task.

An external dependency may be brought into a TRTT-owned project only when necessary, after the exact dependency, reason, licence and security implications are explained and Abu Taher approves the scope. Bring only the minimum required component and preserve required attribution.


## 6. Repository hygiene findings

1. **Conflicting inventory counts:** existing registry search snapshot says 192; current connected listing returns 100. Reconcile using the inventory workflow or a properly authorized paginated API token before declaring a final total.
2. **Missing map link target:** command-center README links to `docs/REPOSITORY-MAP.md`, but that file was not found on the inspected default branch. This PR adds the missing document.
3. **Legacy and inconsistent links:** several inspected READMEs still reference older account/repository paths and alternate casing/slugs. Link correctness should be checked and corrected in dedicated PRs after resolving canonical destinations.
4. **Open work:** PR #37 (Android AVD sizing) was OPEN/unmerged and mergeability false at inspection. PR #15 (evidence-based founder CV) was OPEN/unmerged and mergeable true. These are separate review items; do not bulk-merge.
5. **Branch clutter:** the DR-DK repository branch search returned 40 branches, including many dated feature branches. No branch was deleted; branch-to-PR mapping and stale-branch review remain pending.
6. **Privacy:** the family repository contains identifiable family details in its public README. Owner decision is required before changing repository visibility or content.
7. **No production changes:** no DNS, secrets, workflow dispatch, deployment, Blogger publishing, Telegram sending, repository transfer, deletion or visibility change was performed.

## 7. Recommended target structure

- **Governance:** DR-DK SOVEREIGN AI OS.
- **Command center and durable memory:** TRTT Voyage Diamond King Command Center.
- **Private records:** Diamond King Private Vault.
- **Public identity and portfolio:** abu-taher.
- **Core brand/product repositories:** TRTT Voyage website/publishing, Rise From Ashes Studio, Affiliate Compass, learning journal and explicitly labelled prototypes.
- **Creative/personal archives:** MUSE projects and family project, with privacy settings reviewed by the owner.
- **TRTT-owned adaptations and learning projects:** remain separate repositories under the owner's control and are handled only when selected for a specific TRTT task. Their upstream source repositories are out of scope.

Do not combine repositories or rewrite histories merely to make the organization look smaller. Organize with clear READMEs, topics, repository links and status labels while preserving each project's independent history.

## 8. Next audit sequence

1. Treat the 100-row connector listing and 192-result search snapshot as historical discovery evidence; do not start a broad scan by default.
2. Select one TRTT-VOYAGE-owned repository for one explicitly scoped task.
3. Inspect only the selected TRTT-owned repository and the files required for that task; do not inspect upstream sources or repositories owned by others.
4. Prepare one feature-branch change, run available tests, read back the result and open a PR.
5. Merge only when the standing owner authorization, current evidence and GitHub protections permit it.
