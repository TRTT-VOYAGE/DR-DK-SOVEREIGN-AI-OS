# T-46 — Tool-Call Authorizer Contract

**Programme:** DR-TRTT-OPS-001  
**Component:** DR-DK SOVEREIGN AI OS / AI Runtime  
**Registry key:** `tool-call-authorizer`  
**Status:** Deterministic local policy-preflight library; no tool invocation or runtime integration.

## Purpose

Evaluate whether an explicitly supplied tool-call descriptor fits a deliberately narrow, read-only policy envelope. T-46 is a policy preflight, not a credential verifier, identity provider, owner-approval verifier, permission grant, or tool executor.

## Fixed allowlist

Only these tool labels and their exact operation labels are eligible for read-only preflight:
- `github.get_repository` → `repository_read`
- `github.get_file` → `file_read`
- `github.list_pull_requests` → `pull_request_list`
- `github.get_workflow_runs` → `workflow_run_list`

Every other tool is denied, including shell/command execution, writes, branch creation, pull-request creation, merge, publishing, deployment, secret access and unknown tools. The allowlist is fixed in code and cannot be expanded by the supplied policy.

## Scope contract

The caller supplies an exact policy descriptor with one repository and allowed relative path prefixes. The call must target that exact repository. File reads must remain under an allowed prefix with traversal, absolute paths, empty path segments, backslashes, Unicode control/format characters, surrogate code points, and Unicode line/paragraph separators rejected in both requested paths and policy prefixes. This includes ASCII and C1 controls, bidi overrides and zero-width formatting characters. Cross-repository calls, non-low risk calls, unexpected path fields and malformed/extra fields fail closed.

The policy descriptor is input data, not proof that the caller is the repository owner or that the scope was approved. This library does not verify GitHub permissions, tokens, signatures, approval records or identities.

## Report contract

`authorize_tool_call(tool_call, policy)` returns a stable report with:
- `policy_decision`: `allow_read_only_preflight` or `deny`;
- `eligible`: whether the descriptor satisfies this narrow local policy;
- stable reason codes only, without echoing caller-supplied values;
- `authorization_verified=false`;
- `owner_approval_verified=false`;
- `tool_invocation_permitted=false`;
- `execution_permitted=false`.

An eligible result is not a permission token and must never be treated as authorization to invoke a tool. Any future integration must independently authenticate the caller, verify authoritative owner approval and repository permissions, enforce rate/size limits, bind the exact tool arguments, and re-check policy immediately before invocation.

## Implementation boundary

The module uses Python standard-library code and in-memory inputs only. It does not import provider/executor clients, access files or network, call GitHub, invoke connectors, read secrets, retrieve context, create audit events, or execute tools. No trigger activation, Diamond Brain integration, production operation or live inference is included.

## Acceptance and tests

Tests cover fixed allowlist behavior, exact operation matching, repository binding, path-prefix containment, traversal rejection, ASCII/C1 control and Unicode format/separator rejection, cross-repository denial, malformed/extra fields, risk-tier denial, reason-code-only diagnostics and the invariant that invocation/execution are always disabled.
