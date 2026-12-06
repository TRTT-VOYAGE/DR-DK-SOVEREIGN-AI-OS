# Getting started

## Before making a change

1. Open this repository's [GitHub page](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS).
2. Read the root README and this handbook.
3. Confirm the repository identity by its full name and immutable ID: 1475803227.
4. Check the current default branch and open pull requests before starting work.
5. Create a feature branch; do not edit main directly.

## Local documentation preview

Python 3.10+ and Git are required for the documentation toolchain. From the repository root:

~~~bash
python -m pip install mkdocs==1.6.1
mkdocs serve
~~~

Open the local address printed by MkDocs. To perform the same strict build used by CI:

~~~bash
mkdocs build --strict
~~~

## Documentation locations

- docs/index.md — handbook entry point.
- docs/handbook/ — curated repository-specific guide.
- Existing root docs/*.md files — retained policy and project records.
- Existing wiki/ files, where present — retained legacy Wiki source.

Do not put secrets, access tokens, private keys or recovery codes into documentation, issues or commits.
