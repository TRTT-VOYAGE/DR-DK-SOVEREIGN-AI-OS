# Troubleshooting

## MkDocs is not installed

~~~bash
python -m pip install mkdocs==1.6.1
~~~

## Build reports a missing page

- Check the path and letter case in mkdocs.yml.
- Confirm the Markdown file exists under docs/.
- Use relative links from the current Markdown file.
- Re-run mkdocs build --strict.

## Build reports a broken internal link

Check spelling, file extension and relative path. Do not link to files outside the configured docs/ directory as if they were part of the rendered site. Link to the corresponding GitHub file or preserve the source in the repository's existing Wiki area.

## GitHub Actions did not run

Check whether the changed paths match .github/workflows/docs-build.yml, whether the workflow is enabled and whether the PR event is available to the repository. No run means NOT TESTED, not PASS.

## A feature or integration is unavailable

Record the exact missing permission, credential, service, workflow or runtime dependency. Never work around access controls or paste secrets into chat.
