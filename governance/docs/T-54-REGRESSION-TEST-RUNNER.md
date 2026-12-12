# T-54 — Regression Test Runner

## Purpose

Provide one deterministic entry point for the repository's Python unittest regression suite. The runner is intended for local use and GitHub Actions.

## Usage

~~~bash
python scripts/regression_test_runner.py --tests tests --timeout 300
python scripts/regression_test_runner.py --tests tests --timeout 900 --json
~~~

## Contract

- Invokes only the current Python interpreter with Python's built-in unittest discovery.
- Uses an argument array with shell=False; it accepts no arbitrary command, executable, shell fragment, or environment override.
- Test discovery is constrained to an existing repository-relative directory.
- Timeout is bounded to 1–900 seconds. Timeout and non-zero test exit are reported as failure states.
- JSON output includes status, exit code, duration, timeout, the fixed command and captured test output.

## Security and operational limits

- Workflow permissions are read-only for repository contents.
- No GitHub API calls, tokens, external services, deployment, merge, issue mutation or secrets access.
- The runner executes repository tests; it does not prove that every integration or production service works.
- Node/browser/native platform suites remain covered by their existing dedicated workflows and are not represented as Python regression evidence.

## Verification

Run focused tests with:

~~~bash
python -m unittest tests.test_regression_test_runner -v
~~~

Then run the full suite with the runner. CI must pass on the exact PR head before the capability can be considered verified.
