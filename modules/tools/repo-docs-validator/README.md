# Repository Docs Validator

A small, offline Python utility imported from the first-party TRTT Voyage Free Tools repository.

## What it checks

- The target repository contains `README.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE`, and `FORKING.md`
- The README contains Markdown links to each of the five contributor resources
- Reports missing files and missing links as JSON; exits non-zero when requirements are not met

## Run

From the OS-AI repository root:

```bash
python modules/tools/repo-docs-validator/validate_repo_docs.py --root /path/to/target-repository
python -m unittest discover -s modules/tools/repo-docs-validator -p 'test_*.py' -v
```

No network access or third-party Python packages are required. The utility checks presence and README links only; it does not validate document quality, legal sufficiency, security posture, or repository settings.

## Status

Imported source utility and regression tests are present. Runtime use against a production repository is NOT TESTED.
