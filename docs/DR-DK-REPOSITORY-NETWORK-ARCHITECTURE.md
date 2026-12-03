# DR-DK Sovereign Repository Network — Architecture and Inventory Baseline

Control plane: TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS
Owner namespace: TRTT-VOYAGE
Design: DR-DK is the governed control plane; owner-original repositories are managed nodes; fork/bridge repositories are read-only capability sources until provenance, license, security and compatibility reviews pass.

## Initial live discovery — 2026-12-03

GitHub repository search returned 238 repositories under the TRTT-VOYAGE owner namespace across three pages. A separate fork:false query returned 50 repositories. The remaining 188 entries are not yet individually confirmed as forks in this baseline; they are pending per-repository metadata verification. Search results exposed public/private visibility and default branch, but not full fork parent/source or security metadata in the compact response.

This is a discovery snapshot, not a claim that every repository is a SaaS product or that every private repository is visible to the automation token.

## Evidence and classification

The inventory worker calls GET /users/{owner}/repos?type=owner and records fork, parent.full_name, source.full_name, license.spdx_id, visibility, default branch, language, topics, archive status and push timestamp.

- owner_original: GitHub reports fork=false.
- fork_bridge: GitHub reports fork=true; parent/source is recorded when available.
- unknown: GitHub did not provide a boolean fork field.
- Missing license metadata is not interpreted as permission to copy.
- Security, dependency and capability compatibility remain NOT ASSESSED until their dedicated scanners run.

The report states the visibility scope of the configured token. A repository-scoped GITHUB_TOKEN may not see other private repositories. For full private coverage, configure DRDK_REPOSITORY_READ_TOKEN as an Actions secret with least-privilege read access to all intended repositories. Never commit tokens.

## Target architecture

1. Control plane — DR-DK OS: task IDs, policy, trigger registry, audit log, inventory, scheduling and evidence.
2. Repository registry: canonical identity, owner/fork class, default branch, visibility, capability tags, integration state and last verified SHA.
3. Capability catalogue: upstream source, exact version/commit, license obligations, dependency graph, security findings, adapter interface and test evidence.
4. Node adapter: small, versioned integration contract per owner-original repository; no blanket code copying.
5. Execution plane: GitHub Actions or a separately deployed worker receives a bounded task envelope and runs only allowlisted repository/path actions.
6. Evidence plane: task receipts, test results, PR URLs, approvals and terminal states.
7. SaaS product layer: only suitable original projects become products; libraries, learning archives, backups and infrastructure remain support nodes.

## Integration lifecycle

DISCOVERED → CLASSIFIED → PROVENANCE_REVIEWED → LICENSE_REVIEWED → SECURITY_REVIEWED → CAPABILITY_TESTED → ADAPTER_PROPOSED → OWNER_PR → VERIFIED_NODE

A fork remains read-only. Reusable ideas may be implemented independently behind a DR-DK adapter; copying upstream code requires a compatible license and attribution/notice compliance. No external fork is modified.

## First bounded feature in this PR

Adds a paginated GitHub repository inventory collector, deterministic tests for pagination/classification/API failures, and a manual/CI workflow that uploads a JSON inventory artifact. It deliberately does not claim that security, dependency or license compatibility audits have already been completed.

## Next phases

- Phase 2: per-repository fork parent/source verification for all discovered entries.
- Phase 3: root manifest and dependency inventory (package managers, lockfiles, SBOM where available).
- Phase 4: security posture and vulnerability scanning.
- Phase 5: capability extraction from selected high-value forks, with license/provenance checks.
- Phase 6: node adapter contract, opt-in enrolment, conformance tests and per-repository PRs.
- Phase 7: SaaS readiness assessment by product suitability, not repository count.
