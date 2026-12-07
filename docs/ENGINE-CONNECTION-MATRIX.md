# DR-DK Engine Connection Matrix

**Project:** DR-TRTT-OPS-001  
**System:** DR-DK SOVEREIGN AI OS  
**Snapshot:** 2026-11-28

## Connection rule

A repository link is a governed reference, not permission to run code or write to that repository. All connected engines remain runtime-disabled and not enrolled. See registry/engine-map.json.

## Confirmed provenance samples

| Repository | Verified origin | Licence metadata | Integration decision |
|---|---|---|---|
| TRTT-VOYAGE/react | Fork of react/react | MIT | Package integration only |
| TRTT-VOYAGE/vscode | Fork of microsoft/vscode | MIT | Optional developer tooling |
| TRTT-VOYAGE/ollama | Fork of ollama/ollama | MIT | Local runtime adapter; model licences separate |
| TRTT-VOYAGE/langchain | Fork of langchain-ai/langchain | MIT | Optional Python adapter |
| TRTT-VOYAGE/n8n | Fork of n8n-io/n8n | NOASSERTION | Isolate; fair-code/commercial-use review required |
| TRTT-VOYAGE/openclaw | Fork of openclaw/openclaw | MIT | Isolated; security review required |
| TRTT-VOYAGE/AutoGPT | Fork of Significant-Gravitas/AutoGPT | NOASSERTION | Isolate; licence review required |
| TRTT-VOYAGE/NextChat | Fork of ChatGPTNextWeb/NextChat | MIT | UI reference/integration candidate |
| TRTT-VOYAGE/newspaper-bot-tg | Fork of MS-Jahan/newspaper-bot-tg | MIT | Do not execute pending workflow review |

The following were reported by GitHub API metadata as not forks, but this alone does not establish authorship or licence ownership: TRTTVOYAG-BLOG, trttvoyage-smart-invoice-saas, trtt-ai, TRTT-Voyage-Publishing-Website, trtt-voyage-affiliate-compass, private vault, Sovereign OS and command-memory repository. Their full source, commit provenance and licence review remains incomplete.

## Engine boundaries

- Sovereign Control Plane: registry, policy checks, contracts and job routing.
- Command Memory: append-only decision and execution evidence; not an execution credential store.
- Local Diamond Brain: local UI/gateway only; GitHub Pages does not run Python or host Ollama.
- React: frontend package dependency; do not copy or claim ownership of upstream code.
- VS Code: optional developer tool; not a runtime dependency for end-user products.
- Ollama: local model runtime; inference is not enabled by this repository integration map.
- LangChain: optional orchestration library; never a required dependency unless justified.
- Blogger: editorial and product storefront; theme install and live publishing require explicit approval.
- News/Telegram bots: blocked pending workflow, permission, secret-reference and duplicate-post review.
- Affiliate Compass: candidate adapter; provider terms and credential boundaries require review.
- Private Vault: remains private; no visibility or content changes in this stage.

## Interfaces

1. repository_descriptor — repository identity and provenance.
2. product_job — product brief, requirements, risk and acceptance criteria.
3. artifact_manifest — versioned outputs and checksums.
4. approval_gate — explicit authorization for restricted actions.
5. release_record — verified release URL, SHA, rollback and support information.

## Not connected yet

GitHub PR executor, GitLab mirror/restore verifier, Blogger theme installer, live publisher, Telegram sender, payment processor, cloud SaaS auth/database/billing and production deployment orchestrator.

## Metadata pilot scope

The Batch-01 metadata workflow runs only for repositories with exactly one explicit provisional read-only capability contract: the Publishing Website and the newspaper-bot fork. Other Batch-01 candidates remain in the review queue and are not routed until their own contracts exist. An integration dossier or registry entry alone is not an execution contract.

## Verification

python scripts/validate_engine_registry.py checks the 192-record inventory, repository IDs, visibility counts, safe operations, engine references, disabled runtime and approval gates. GitHub Actions runs the validator and tests on pull requests.

## GitLab backup status (checked 2026-11-28)

- Sovereign OS and Command Memory have no exact-name GitLab project matches.
- The GitLab private news-bot project exists, but its import source points to the older Cocvghuj namespace and its main commit differs from the current TRTT-VOYAGE GitHub main commit. It is not a verified mirror.
- A second public news-bot project is marked for deletion in GitLab; no action was taken.
- A sensitive runner-token field appeared in project metadata output. Its value was not stored in repository files or memory. Rotate/revoke it in GitLab settings; no settings change was made.
- Full machine-readable findings: registry/gitlab-mirror-status.json.
