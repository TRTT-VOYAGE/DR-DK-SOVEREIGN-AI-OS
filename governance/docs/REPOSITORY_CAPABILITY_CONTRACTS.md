# Repository Capability Contracts and Read-Only Adapter

## Purpose
A capability contract is a per-repository policy boundary. It records the exact repository identity, evidence level, allowed operations, API methods, endpoint allowlist, enrollment state and hard safety gates. A contract is not an enrollment grant.

## Initial core contracts
- `contracts/core/sovereign-os.json`
- `contracts/core/command-center.json`
- `contracts/core/profile-hub.json`

These three repositories were confirmed through GitHub repository metadata on 2026-11-28. The Command Center and profile-hub README files were also fetched. Identity provenance, license, workflow, dependency and platform-security reviews are incomplete; contracts therefore remain `provisional_read_only` and `not_enrolled`.

## Adapter boundary
`scripts/github_readonly_adapter.py` performs only an unauthenticated public GitHub API request:

`GET https://api.github.com/repos/{owner}/{repo}`

It verifies the exact repository identity and returns a small metadata projection. It does not:
- read source files, issues, pull requests, actions or secrets;
- send an Authorization header or use environment credentials;
- create branches, commits, pull requests or workflow dispatches;
- write, delete, publish or deploy anything.

The adapter requires the contract's exact endpoint, GET-only method, disabled runtime, metadata-inspection permission and every safety gate explicitly false.

## Run locally
```bash
python -m unittest discover -s tests -v
python scripts/github_readonly_adapter.py --contract contracts/core/command-center.json
```

The live command contacts the public GitHub metadata endpoint. Unit tests use a mocked response and make no network request.

## Promotion gates
Before a repository can move beyond provisional read-only:
1. Confirm first-party ownership, repository identity and permissions.
2. Review fork/upstream provenance and applicable license.
3. Inspect workflow permissions, dependencies and security posture.
4. Review the proposed contract and endpoint allowlist.
5. Obtain explicit owner approval for enrollment.
6. Add negative tests and audit evidence for any new capability.

No repository is enrolled by this change. Runtime remains disabled globally. PR-only scoped changes, live publishing, Telegram distribution, production deployment, DNS/security changes and destructive operations remain separate approval-gated capabilities.
