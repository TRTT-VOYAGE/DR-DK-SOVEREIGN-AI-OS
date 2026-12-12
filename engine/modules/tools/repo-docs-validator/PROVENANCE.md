# Provenance — Repository Docs Validator

- Destination: `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/modules/tools/repo-docs-validator/`
- Source repository: `TRTT-VOYAGE/DR-DK-SAAS-NEW` (private, owner-controlled first-party repository)
- Source commit: `d15cde155fcdbd9fd4b47e07be3bcaf87526b166`
- Source script: `scripts/validate_repo_docs.py`
- Source script blob: `50cb21656b40e5605e3230a4ee794d879a11402a`
- Source regression tests: `tests/test_validate_repo_docs.py`
- Source test blob: `bed2cc56e4d609787c90e16572243211e874e9fd`
- Source license: scoped first-party MIT, copyright © 2026 Abu Taher; original scope statement and notice preserved in this directory.
- Selection: self-contained Python utility using only the standard library; no network calls, credentials, runtime services, or third-party dependencies.
- Changes: source utility preserved; regression tests adapted only for the new colocated module path; destination usage documentation added.
- Security scope: reads README and required resource file presence under a caller-supplied local root; does not execute target files or access the network.
- Validation: destination unit tests and exact-head GitHub checks are required; production repository use is NOT TESTED.
- Activation: this import is not automatically invoked by OS-AI. A separate governed workflow integration is required before automatic execution.
