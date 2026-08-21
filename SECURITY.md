# Security Policy

## Supported versions

Security fixes are applied to the latest released version.

## Reporting

Please use the repository's [private vulnerability reporting form](https://github.com/KanadeK/dinner-dag/security/advisories/new).
Do not include exploit details in a public issue. Expect an acknowledgement
within seven days.

## Scope

Dinner DAG reads local JSON and writes only an explicitly requested output path.
It performs no network requests and stores no credentials or personal data.
Relevant reports include path handling, markup injection, arbitrary code
execution, package contents, or denial of service outside documented limits.
