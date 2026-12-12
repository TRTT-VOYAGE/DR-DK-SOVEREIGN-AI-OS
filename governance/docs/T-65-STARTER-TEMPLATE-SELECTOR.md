# T-65 — Starter Template Selector

## Purpose
Rank caller-supplied starter-template catalog entries against explicit project constraints. Hard gates prevent a candidate from being marked eligible when license metadata, provenance, required capabilities, runtime, deployment target, data sensitivity, tests, security review or maintenance status fail.

## Contract
Import `selectStarterTemplates` from `agent-bridge/starter-template-selector.mjs`.

The project supplies required/preferred capabilities, runtime, deployment target, data sensitivity, database/authentication needs, commercial-use intent, attribution ability and accepted license identifiers. Each template supplies capabilities, supported runtimes/deployment targets/data classifications, license metadata, HTTPS source URL, provenance status, test/security evidence, maintenance status and version.

## Ranking
The score is a deterministic fit indicator: required capabilities 30%, preferred capabilities 10%, runtime 15%, deployment target 10%, data sensitivity 10%, database 5%, authentication 5%, test evidence 10%, maintenance 5%. Eligibility is separate from score and requires all explicit hard gates to pass.

## Safety and evidence boundary
- All catalog and project metadata is caller-supplied and NOT independently verified.
- A caller-provided provenance state of `caller_verified` is not an independent verification by this selector.
- License identifiers and permission flags are screening inputs, not legal advice or a license-compliance conclusion.
- Eligible means shortlist candidate only; it does not authorize adoption, cloning, forking, modification, publishing or deployment.
- No network calls, source fetches, repository mutations or credential access occur.

## Test
`node --test tests/test_starter_template_selector.mjs`
