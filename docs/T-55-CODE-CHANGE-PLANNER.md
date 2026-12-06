# T-55 — Code Change Planner

## Purpose

Turn a declarative list of proposed repository changes into a deterministic, dependency-ordered review plan. This is a planning utility, not an autonomous code editor.

## Input

A JSON object with a `changes` array. Each entry contains a repository-relative `path`, an `action` (`add`, `modify`, `delete`, `test`, or `document`), a short `summary`, and optional `depends_on` paths.

## Output

The planner emits `PLAN_ONLY`, an ordered step list, required review/test/PR gates, and explicit prohibited automatic actions. It rejects duplicate paths, path traversal, unknown dependencies, unsupported actions, excessive inputs and dependency cycles.

## Safety boundary

- Does not read or write repository files beyond the supplied JSON input.
- Does not execute commands, edit code, call GitHub, create branches or open PRs.
- Always sets `execution_authorized` to false.
- Merge, deploy, publish, secret changes, branch deletion and production settings are prohibited automatic actions.

## Usage

~~~bash
python scripts/code_change_planner.py change-request.json
~~~

## Verification

~~~bash
python -m unittest tests.test_code_change_planner -v
~~~

The planner's output is advisory. Human review and the repository's normal feature-branch, tests, diff inspection and PR gates remain mandatory.
