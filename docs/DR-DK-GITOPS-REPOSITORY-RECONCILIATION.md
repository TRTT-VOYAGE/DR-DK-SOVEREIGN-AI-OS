# DR-DK GitOps Repository Reconciliation

## Reconciliation loop

1. **Observe** — collect owner-visible repository metadata through GitHub REST GET requests.
2. **Normalize** — produce a deterministic snapshot; omit run timestamps so unchanged state does not create noise.
3. **Compare** — Git compares the observed snapshot with the last reviewed snapshot.
4. **Propose** — GitHub Actions creates or updates one automation branch and opens/updates a pull request.
5. **Validate** — inventory contract tests run before collection; PR checks validate the proposed change.
6. **Approve** — the Owner reviews the diff and decides whether to merge.
7. **Reconcile again** — the scheduled run detects subsequent drift.

## Scope and safety

- Target owner: TRTT-VOYAGE.
- Credential: DRDK_REPOSITORY_READ_TOKEN, stored only as a GitHub Actions secret and expected to have read-only repository metadata access across the intended fleet.
- The workflow fails closed if that credential is absent. It does not silently fall back to the repository-scoped GITHUB_TOKEN, which could produce an incomplete fleet view.
- The collector uses metadata GET requests only. It does not inspect source code, read secret values, change repository settings, or enroll repositories for runtime use.
- The workflow may write only to its dedicated automation branch through the PR-creation action. It never writes to main.
- Pull requests are proposals. There is no auto-merge, deployment, publishing, deletion, force-push, or production mutation.
- Fork status and license metadata are classification signals, not proof of authorship, legal rights, or commercial-use permission.
- Private repositories not visible to the configured credential remain outside the observed scope.

## Evidence and operational status

- Existing collector: scripts/drdk_repository_network_inventory.mjs.
- Existing collector tests: tests/test_drdk_repository_network_inventory.mjs.
- Scheduled workflow: .github/workflows/gitops-repository-reconciliation.yml.
- Persisted observed-state input: inventory/live-repository-network-inventory.json.

**Activation dependency:** an Owner/maintainer must configure DRDK_REPOSITORY_READ_TOKEN in repository Actions secrets with read-only access to the intended repositories. Do not paste the token into chat or commit it to source.

**Not claimed:** this workflow does not yet reconcile application source code across all nine repositories, and it does not prove end-to-end runtime integration. It establishes a repeatable, review-gated metadata reconciliation loop as the first GitOps control-plane slice.

## Nine-repository desired state

The machine-readable target is `registry/desired-state-nine-core-repositories.json`. It declares the nine core repositories, their intended roles, logical dependency edges, reconciliation stages, and non-negotiable safety settings.

The dependency edges describe intended architecture only. They are **not** evidence that repositories currently call one another or share a working runtime. Each edge must be promoted only after the relevant repository contract, least-privilege permissions, CI checks, and an end-to-end test are available.

Reconciliation is repository-scoped: a detected drift creates a proposal in the affected repository. The control plane does not copy code into every repository, bulk-enroll repositories, or merge/deploy changes automatically. The registry itself is validated for exactly nine unique repositories, safe defaults, and resolvable dependency references.
