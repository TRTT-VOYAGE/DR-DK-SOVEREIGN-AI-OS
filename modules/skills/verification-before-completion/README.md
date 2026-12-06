# Verification Before Completion — OS-AI integration note

This directory contains an unmodified, MIT-licensed skill imported from Superpowers.

## Intended use
Use this as a reference workflow before reporting that code, tests, builds, integrations, or repository changes are complete. Require fresh command output, read the exit code and failures, and report only what the evidence supports.

## DR-DK governance overlay
The source skill is subordinate to DR-DK OS-AI governance:
- Never bypass Owner approval, branch protection, review, or deployment gates.
- A fresh verification result does not authorize merge, publish, deployment, secret changes, or destructive actions.
- Report PASS / FAIL / NOT TESTED / BLOCKED with exact evidence.
- Do not claim a live integration from mocks, static checks, or synthetic tests.

## Activation status
NOT ACTIVATED. This file does not register a plugin, install a runtime hook, or automatically load the skill. Runtime wiring and end-to-end activation require a separate tested implementation.
